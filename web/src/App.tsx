import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  useLocation,
} from 'react-router';
import { Spinner } from './components/ui';
import { useAuth } from './lib/auth';
import { AppLayout } from './routes/AppLayout';
import { AuthPage } from './routes/AuthPage';
import { LandingPage } from './routes/LandingPage';
import { ListPage } from './routes/ListPage';
import { ListsIndex } from './routes/ListsIndex';
import { PrivacyPage } from './routes/PrivacyPage';

function Splash() {
  return (
    <div className="grid h-full place-items-center">
      <Spinner />
    </div>
  );
}

/** Signed-out visitors are sent to /login, then brought back afterwards. */
function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Splash />;
  if (status === 'anonymous') {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }
  return <Outlet />;
}

function PublicOnly() {
  const { status } = useAuth();
  if (status === 'loading') return <Splash />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}

function HomeRoute() {
  const { status } = useAuth();
  if (status === 'loading') return <Splash />;
  if (status === 'anonymous') return <LandingPage />;
  return (
    <AppLayout>
      <ListsIndex />
    </AppLayout>
  );
}

const router = createBrowserRouter([
  { path: '/', element: <HomeRoute /> },
  { path: '/privacy', element: <PrivacyPage /> },
  {
    element: <PublicOnly />,
    children: [
      { path: '/login', element: <AuthPage mode="login" /> },
      { path: '/signup', element: <AuthPage mode="signup" /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [{ path: '/lists/:id', element: <ListPage /> }],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}