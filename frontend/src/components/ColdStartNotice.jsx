import Alert from './Alert';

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
