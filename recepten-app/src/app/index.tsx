// src/app/index.tsx (of app/index.tsx in de root)
import { Redirect } from 'expo-router';

export default function Index() {
  return <Redirect href="/(tabs)" />;
}