import { notFound } from 'next/navigation';

// Senza questa rotta gli indirizzi sbagliati mostrerebbero la pagina di errore di Next, senza menu né carrello.
export default function UnknownPage() {
  notFound();
}
