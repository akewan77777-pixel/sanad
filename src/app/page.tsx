import { LoginScreen } from '../components/login-screen';

/**
 * Static on purpose: the first screen is prerendered and served from the CDN, so the
 * very first visit paints immediately instead of waiting for a serverless function.
 * An existing session is detected on the client and redirected from there.
 */
export default function LoginPage() {
  return <LoginScreen />;
}
