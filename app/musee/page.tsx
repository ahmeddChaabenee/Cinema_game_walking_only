'use client';
import dynamic from 'next/dynamic';
import { useState, type KeyboardEvent } from 'react';

const Musee = dynamic(() => import('@/components/musee/Musee'), {
  ssr: false,
  loading: () => (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#05060d', color: '#fff', fontFamily: 'sans-serif' }}>
      Chargement du Couloir du Temps…
    </div>
  ),
});

export default function Page() {
  const [nom, setNom] = useState('');
  const [valide, setValide] = useState(false);

  const entrer = () => {
    const n = nom.trim();
    if (n) {
      setNom(n);
      setValide(true);
    }
  };

  const surTouche = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      entrer();
    }
  };

  if (valide) return <Musee nom={nom} />;

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#05060d', color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ textAlign: 'center', maxWidth: 420, padding: 24 }}>
        <h1 style={{ fontSize: 28, marginBottom: 8 }}>Musée des réussites de l&apos;Humanité</h1>
        <p style={{ opacity: 0.8, marginBottom: 24 }}>
          Vos souvenirs du futur sont ici. Dites-nous qui vous êtes pour les retrouver.
        </p>
        <label htmlFor="nom" style={{ display: 'block', marginBottom: 8 }}>
          Votre nom
        </label>
        <input
          id="nom"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          onKeyDown={surTouche}
          autoFocus
          maxLength={24}
          style={{ width: '100%', padding: 12, fontSize: 18, borderRadius: 8, border: '2px solid #4cc9f0', background: '#0d1020', color: '#fff' }}
        />
        <button
          type="button"
          onClick={entrer}
          style={{ marginTop: 16, padding: '12px 28px', fontSize: 16, borderRadius: 8, border: 'none', background: '#ffd166', cursor: 'pointer', fontWeight: 'bold' }}
        >
          Entrer dans le Couloir du Temps
        </button>
      </div>
    </main>
  );
}