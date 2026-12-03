import { redirect } from 'next/navigation';

/* L'accueil mène directement à l'entrée du musée. */
export default function Home() {
  redirect('/musee');
}
