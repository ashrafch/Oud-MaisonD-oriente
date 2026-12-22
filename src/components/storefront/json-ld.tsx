/** Dati strutturati per i motori di ricerca. `<` va protetto: un testo del catalogo non deve poter chiudere lo script. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
