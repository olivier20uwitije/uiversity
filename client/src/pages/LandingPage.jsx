import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const features = [
  { title: 'Academics & Courses', text: 'Track courses, assignments, exams and materials in one place.' },
  { title: 'Smart Planner & Tasks', text: 'Organise your timetable, study sessions and deadlines.' },
  { title: 'Skills & Career', text: 'Close skill gaps, discover opportunities and build your portfolio.' },
  { title: 'Community & Mentorship', text: 'Connect with peers, study groups and mentors.' },
];

export default function LandingPage() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-navy-900 text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="text-2xl font-extrabold tracking-tight">UNI360</span>
        <nav className="flex items-center gap-3">
          {user ? (
            <Link to="/dashboard" className="btn-primary">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-secondary !border-white/20 !bg-transparent !text-white hover:!bg-white/10">
                Sign in
              </Link>
              <Link to="/register" className="btn-primary">
                Create account
              </Link>
            </>
          )}
        </nav>
      </header>
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-10 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-300">Student success platform</p>
        <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">
          Your University Life. Connected. Intelligent. Empowered.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base text-slate-300 sm:text-lg">
          UNI360 brings your courses, planner, skills, career growth, finances and campus community together.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to={user ? '/dashboard' : '/register'} className="btn-primary !px-6 !py-3">
            {user ? 'Go to your dashboard' : 'Get started free'}
          </Link>
          <Link
            to={user ? '/courses' : '/login'}
            className="btn-secondary !border-white/20 !bg-transparent !px-6 !py-3 !text-white hover:!bg-white/10"
          >
            {user ? 'Browse courses' : 'Sign in to your account'}
          </Link>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-20 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((feature) => (
          <div key={feature.title} className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-lg font-bold">{feature.title}</h2>
            <p className="mt-2 text-sm text-slate-300">{feature.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
