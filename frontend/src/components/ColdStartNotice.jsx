import Alert from './Alert';

// Banner displayed when an API request takes longer than 3 seconds due to cold start.
export default function ColdStartNotice({ visible }) {
  if (!visible) {
    return null;
  }

  return (
    <Alert variant="info">
      Le serveur se réveille, cela peut prendre jusqu&apos;à 30 secondes.
    </Alert>
  );
}
