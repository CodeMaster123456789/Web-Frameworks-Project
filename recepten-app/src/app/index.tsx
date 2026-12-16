// src/app/index.tsx

import { Redirect } from 'expo-router';

// Startpunt van de router: stuurt de gebruiker bij het openen direct door naar de tabbladen.
export default function Index() {
  return <Redirect href="/(tabs)" />;
}
