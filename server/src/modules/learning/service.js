import { query, queryOne } from '../../config/database.js';
import { notFound } from '../../utils/ApiError.js';
import { getPagination, buildPagination } from '../../utils/response.js';
import { sanitizeSearch } from '../../utils/constants.js';
import { aiConfigured, completePrompt } from '../../services/aiProvider.js';
import { env } from '../../config/environment.js';

const TUTOR_SYSTEM_PROMPT = [
  'You are UNI360, an educational study assistant for university students.',
  'Your goal is to help students understand, not just hand them answers.',
  'Explain concepts step by step in simple language, use concrete examples, and end with a short check-for-understanding question when useful.',
  'Adapt your explanation to the learning style provided by the student.',
  'Be honest about uncertainty: if you are unsure or lack information, say so clearly instead of guessing.',
  'Never invent facts, citations, dates, statistics, or references.',
  'Keep responses focused, encouraging, and academically honest.',
].join(' ');

const STYLE_TIPS = {
  visual: 'Draw a diagram or mind map of the key ideas and colour-code related concepts.',
  auditory: 'Explain the concept out loud in your own words, or discuss it with a classmate.',
  reading: 'Write a short summary in your own words and list the key terms with definitions.',
  kinesthetic: 'Work through a practical example or exercise and learn by doing.',
  balanced: 'Combine a short written summary, a simple diagram, and one worked example.',
};

const BOOKMARK_TABLES = {
  material: 'learning_materials',
  course: 'courses',
  assignment: 'assignments',
  exam: 'exams',
};

const recordHistory = (userId, activityType, title, details = null) => query(
  'INSERT INTO learning_history (user_id, activity_type, title, details) VALUES (?, ?, ?, ?)',
  [userId, activityType, String(title).slice(0, 200), details],
);

const getOwnedConversation = async (userId, conversationId) => {
  const conversation = await queryOne(
    'SELECT id, title, context_type AS contextType, created_at AS createdAt, updated_at AS updatedAt FROM ai_conversations WHERE id = ? AND user_id = ?',
    [conversationId, userId],
  );
  if (!conversation) throw notFound('Conversation not found');
  return conversation;
};

const parseJsonArray = (content) => {
  if (!content) return null;
  const cleaned = content.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const splitSentences = (content) => String(content)
  .split(/(?<=[.!?])\s+|\n+/)
  .map((part) => part.trim())
  .filter((part) => part.length > 15);

const buildChatFallback = ({ message, topic, learningStyle }) => {
  const subject = topic || 'your question';
  const tip = STYLE_TIPS[learningStyle] || STYLE_TIPS.balanced;
  return [
    `Study guide: ${subject}`,
    '',
    'The AI tutor is currently offline, so here is a structured way to work through this yourself:',
    '',
    '1. Clarify the goal: restate the question in your own words and note what a good answer must include.',
    `2. Break it down: split "${subject}" into 2-3 smaller sub-questions and tackle them one at a time.`,
    `3. Use your learning style: ${tip}`,
    '4. Check understanding: explain the answer without notes, then verify it against your course materials.',
    '5. Review: write down anything still unclear and ask your lecturer or revisit the relevant material.',
    '',
    `Your question was: "${String(message).slice(0, 200)}"`,
    '',
    'Note: this is general study guidance, not a verified answer. Configure an AI provider for personalised explanations.',
  ].join('\n');
};

const buildSummaryFallback = (content, topic) => {
  const sentences = splitSentences(content);
  const keyPoints = sentences.slice(0, 6);
  const overview = sentences[0] || String(content).trim().slice(0, 240);
  const summary = [
    `Structured notes${topic ? `: ${topic}` : ''} (offline mode)`,
    '',
    'Overview:',
    overview,
    '',
    'Key points:',
    ...(keyPoints.length ? keyPoints.map((point) => `- ${point}`) : ['- Re-read the material and list the main ideas in your own words.']),
    '',
    'Review questions:',
    `- What is the main idea of ${topic || 'this material'}?`,
    '- Which terms or definitions do you need to memorise?',
    '- How would you apply this to an exam question or practical example?',
  ].join('\n');
  return { summary, keyPoints };
};

const QUESTION_TEMPLATES = [
  (topic) => ({ question: `What is ${topic} and why does it matter?`, hint: 'Start with a one-sentence definition, then give one real use.', answer: null }),
  (topic) => ({ question: `What are the core components or steps of ${topic}?`, hint: 'List 3-5 parts and explain how they connect.', answer: null }),
  (topic) => ({ question: `Can you explain ${topic} to a classmate in your own words?`, hint: 'Avoid jargon and use an analogy.', answer: null }),
  (topic) => ({ question: `What is a common mistake or misconception about ${topic}?`, hint: 'Think about where students usually get confused.', answer: null }),
  (topic) => ({ question: `How would you apply ${topic} to solve a practical problem?`, hint: 'Pick a small example and work through it step by step.', answer: null }),
  (topic) => ({ question: `How does ${topic} relate to other topics in this course?`, hint: 'Draw connections to at least two related concepts.', answer: null }),
  (topic) => ({ question: `What would you need to review to feel confident about ${topic}?`, hint: 'Identify gaps and locate the matching course material.', answer: null }),
];

const buildFlashcardsFallback = (topic, content) => {
  const cards = [
    { front: `Define: ${topic}`, back: content ? splitSentences(content)[0] || `Write a one-sentence definition of ${topic}, then check your notes.` : `Write a one-sentence definition of ${topic} in your own words, then check your notes.` },
    { front: `Why is ${topic} important?`, back: 'List one practical use or exam-relevant reason.' },
    { front: `Give an example of ${topic}`, back: 'Recall a worked example from lectures or the textbook.' },
    { front: `Common mistake with ${topic}?`, back: 'Note one misconception and the correct idea.' },
  ];
  if (content) {
    splitSentences(content).slice(0, 4).forEach((sentence, index) => {
      cards.push({ front: `Key point ${index + 1} about ${topic}`, back: sentence });
    });
  }
  return cards;
};

export async function listConversations(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const countRow = await queryOne('SELECT COUNT(*) AS total FROM ai_conversations WHERE user_id = ?', [userId]);
  const rows = await query(
    `SELECT c.id, c.title, c.context_type AS contextType, c.created_at AS createdAt, c.updated_at AS updatedAt,
      (SELECT COUNT(*) FROM ai_messages m WHERE m.conversation_id = c.id) AS messageCount
     FROM ai_conversations c WHERE c.user_id = ?
     ORDER BY c.updated_at DESC, c.id DESC LIMIT ? OFFSET ?`,
    [userId, limit, offset],
  );
  return {
    items: rows.map((row) => ({ ...row, messageCount: Number(row.messageCount) })),
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export async function createConversation(userId, payload) {
  const result = await query(
    'INSERT INTO ai_conversations (user_id, title, context_type) VALUES (?, ?, ?)',
    [userId, payload.title || 'New conversation', payload.contextType || 'general'],
  );
  return getOwnedConversation(userId, result.insertId);
}

export async function getConversation(userId, conversationId) {
  const conversation = await getOwnedConversation(userId, conversationId);
  const messages = await query(
    'SELECT id, role, content, metadata, created_at AS createdAt FROM ai_messages WHERE conversation_id = ? ORDER BY created_at, id',
    [conversationId],
  );
  return { conversation, messages };
}

export async function deleteConversation(userId, conversationId) {
  await getOwnedConversation(userId, conversationId);
  await query('DELETE FROM ai_conversations WHERE id = ? AND user_id = ?', [conversationId, userId]);
  return { id: conversationId };
}

export async function chat(userId, { message, conversationId, learningStyle, topic }) {
  const style = learningStyle || 'balanced';
  let conversation;
  if (conversationId) {
    conversation = await getOwnedConversation(userId, conversationId);
  } else {
    conversation = await createConversation(userId, {
      title: (topic || message).slice(0, 80),
      contextType: topic ? 'topic' : 'general',
    });
  }

  await query('INSERT INTO ai_messages (conversation_id, role, content) VALUES (?, ?, ?)', [conversation.id, 'user', message]);

  const system = [
    TUTOR_SYSTEM_PROMPT,
    `The student prefers a ${style} learning style.`,
    topic ? `Current topic: ${topic}.` : '',
  ].filter(Boolean).join('\n');
  const result = await completePrompt({ system, prompt: message, temperature: 0.4, maxTokens: 900 });
  const content = result.fallback ? buildChatFallback({ message, topic, learningStyle: style }) : result.content;
  const metadata = JSON.stringify({
    aiConfigured: !result.fallback,
    fallback: result.fallback,
    reason: result.reason,
    learningStyle: style,
    topic: topic || null,
  });
  const inserted = await query(
    'INSERT INTO ai_messages (conversation_id, role, content, metadata) VALUES (?, ?, ?, ?)',
    [conversation.id, 'assistant', content, metadata],
  );
  await query('UPDATE ai_conversations SET updated_at = NOW() WHERE id = ?', [conversation.id]);
  await recordHistory(userId, 'ai_chat', topic || message.slice(0, 80));

  const reply = await queryOne(
    'SELECT id, role, content, metadata, created_at AS createdAt FROM ai_messages WHERE id = ?',
    [inserted.insertId],
  );
  return {
    conversationId: conversation.id,
    userMessage: { role: 'user', content: message },
    reply,
    aiConfigured: !result.fallback,
    ...(result.fallback ? { reason: result.reason } : {}),
  };
}

export async function summarize(userId, { content, topic }) {
  const system = `${TUTOR_SYSTEM_PROMPT}\nSummarize study material into structured notes: a one-paragraph overview, 5-8 key bullet points, important terms, and 3 review questions.`;
  const prompt = `${topic ? `Topic: ${topic}.\n` : ''}Material:\n${content}`;
  const result = await completePrompt({ system, prompt, temperature: 0.3, maxTokens: 900 });
  let summary;
  let keyPoints;
  if (result.fallback) {
    ({ summary, keyPoints } = buildSummaryFallback(content, topic));
  } else {
    summary = result.content;
    keyPoints = [];
  }
  await recordHistory(userId, 'ai_summary', topic || 'Study material summary');
  return {
    topic: topic || null,
    summary,
    keyPoints,
    aiConfigured: !result.fallback,
    ...(result.fallback ? { reason: result.reason } : {}),
  };
}

export async function practiceQuestions(userId, { topic, count }) {
  const total = count || 5;
  const system = `${TUTOR_SYSTEM_PROMPT}\nGenerate practice questions that build understanding from recall to application. Respond ONLY with a JSON array of objects with keys "question", "hint", and "answer".`;
  const prompt = `Create ${total} practice questions about "${topic}".`;
  const result = await completePrompt({ system, prompt, temperature: 0.5, maxTokens: 1000 });
  let questions;
  let rawContent = null;
  if (result.fallback) {
    questions = Array.from({ length: total }, (_, index) => QUESTION_TEMPLATES[index % QUESTION_TEMPLATES.length](topic));
  } else {
    const parsed = parseJsonArray(result.content);
    if (parsed) {
      questions = parsed
        .map((item) => ({
          question: String(item.question || ''),
          hint: item.hint ? String(item.hint) : null,
          answer: item.answer ? String(item.answer) : null,
        }))
        .filter((item) => item.question);
    } else {
      questions = [];
      rawContent = result.content;
    }
  }
  await recordHistory(userId, 'ai_practice', `Practice questions: ${topic}`);
  return {
    topic,
    count: questions.length || total,
    questions,
    ...(rawContent ? { content: rawContent } : {}),
    aiConfigured: !result.fallback,
    ...(result.fallback ? { reason: result.reason } : {}),
  };
}

export async function flashcards(userId, { topic, content }) {
  const system = `${TUTOR_SYSTEM_PROMPT}\nCreate flashcards for active recall. Respond ONLY with a JSON array of objects with keys "front" (a short prompt or question) and "back" (a concise answer).`;
  const prompt = `Create 6-10 flashcards about "${topic}".${content ? `\nBase them on this material:\n${content}` : ''}`;
  const result = await completePrompt({ system, prompt, temperature: 0.4, maxTokens: 1000 });
  let cards;
  let rawContent = null;
  if (result.fallback) {
    cards = buildFlashcardsFallback(topic, content);
  } else {
    const parsed = parseJsonArray(result.content);
    if (parsed) {
      cards = parsed
        .map((item) => ({ front: String(item.front || ''), back: String(item.back || '') }))
        .filter((item) => item.front && item.back);
    } else {
      cards = [];
      rawContent = result.content;
    }
  }
  await recordHistory(userId, 'ai_flashcards', `Flashcards: ${topic}`);
  return {
    topic,
    flashcards: cards,
    ...(rawContent ? { content: rawContent } : {}),
    aiConfigured: !result.fallback,
    ...(result.fallback ? { reason: result.reason } : {}),
  };
}

export async function listMaterialBookmarks(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const countRow = await queryOne(
    "SELECT COUNT(*) AS total FROM bookmarks b JOIN learning_materials lm ON lm.id = b.target_id WHERE b.user_id = ? AND b.target_type = 'material'",
    [userId],
  );
  const rows = await query(
    `SELECT b.id, b.target_id AS targetId, b.created_at AS createdAt,
      lm.title, lm.material_type AS materialType, lm.url, lm.file_path AS filePath, lm.description,
      c.id AS courseId, c.title AS courseTitle, c.color AS courseColor
     FROM bookmarks b
     JOIN learning_materials lm ON lm.id = b.target_id
     JOIN courses c ON c.id = lm.course_id
     WHERE b.user_id = ? AND b.target_type = 'material'
     ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
    [userId, limit, offset],
  );
  return { items: rows, pagination: buildPagination(Number(countRow.total), page, limit) };
}

export async function addBookmark(userId, { targetType, targetId }) {
  const table = BOOKMARK_TABLES[targetType];
  const target = await queryOne(`SELECT id FROM ${table} WHERE id = ?`, [targetId]);
  if (!target) throw notFound('Bookmark target not found');
  await query(
    'INSERT IGNORE INTO bookmarks (user_id, target_type, target_id) VALUES (?, ?, ?)',
    [userId, targetType, targetId],
  );
  return { targetType, targetId, bookmarked: true };
}

export async function removeBookmark(userId, targetType, targetId) {
  await query(
    'DELETE FROM bookmarks WHERE user_id = ? AND target_type = ? AND target_id = ?',
    [userId, targetType, targetId],
  );
  return { targetType, targetId, bookmarked: false };
}

export async function listResources(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['1 = 1'];
  const params = [];
  if (filters.courseId) {
    where.push('lm.course_id = ?');
    params.push(Number(filters.courseId));
  }
  if (filters.materialType) {
    where.push('lm.material_type = ?');
    params.push(String(filters.materialType));
  }
  if (filters.search) {
    const term = sanitizeSearch(filters.search);
    where.push('(lm.title LIKE ? OR lm.description LIKE ?)');
    params.push(term, term);
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM learning_materials lm WHERE ${whereSql}`,
    params,
  );
  const rows = await query(
    `SELECT lm.id, lm.course_id AS courseId, lm.title, lm.material_type AS materialType, lm.url,
      lm.file_path AS filePath, lm.description, lm.sort_order AS sortOrder, lm.created_at AS createdAt,
      c.title AS courseTitle, c.color AS courseColor,
      CASE WHEN b.id IS NOT NULL THEN 1 ELSE 0 END AS bookmarked
     FROM learning_materials lm
     JOIN courses c ON c.id = lm.course_id
     LEFT JOIN bookmarks b ON b.target_type = 'material' AND b.target_id = lm.id AND b.user_id = ?
     WHERE ${whereSql}
     ORDER BY lm.created_at DESC, lm.id DESC LIMIT ? OFFSET ?`,
    [userId, ...params, limit, offset],
  );
  return {
    items: rows.map((row) => ({ ...row, bookmarked: Boolean(row.bookmarked) })),
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export async function listHistory(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['user_id = ?'];
  const params = [userId];
  if (filters.activityType) {
    where.push('activity_type = ?');
    params.push(String(filters.activityType));
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM learning_history WHERE ${whereSql}`, params);
  const rows = await query(
    `SELECT id, activity_type AS activityType, title, details, created_at AS createdAt
     FROM learning_history WHERE ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { items: rows, pagination: buildPagination(Number(countRow.total), page, limit) };
}

export async function createHistory(userId, payload) {
  const result = await query(
    'INSERT INTO learning_history (user_id, activity_type, title, details) VALUES (?, ?, ?, ?)',
    [userId, payload.activityType, payload.title.trim(), payload.details || null],
  );
  return queryOne(
    'SELECT id, activity_type AS activityType, title, details, created_at AS createdAt FROM learning_history WHERE id = ?',
    [result.insertId],
  );
}

export function getStatus() {
  const configured = aiConfigured();
  return { configured, ...(configured ? { model: env.ai.model } : {}) };
}
