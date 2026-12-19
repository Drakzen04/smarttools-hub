/**
 * Global 404 for requests that never enter a locale segment (static
 * files, bad paths). Plain HTML, no external dependency.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: 'system-ui, sans-serif',
          display: 'flex',
          minHeight: '100vh',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
          color: '#0f172a'
        }}
      >
        <div style={{textAlign: 'center'}}>
          <p style={{fontSize: 64, fontWeight: 800, color: '#bfdbfe', margin: 0}}>404</p>
          <h1 style={{fontSize: 24, marginTop: 12}}>Page not found</h1>
          <p style={{color: '#64748b', marginTop: 8}}>Page introuvable</p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- global 404 renders outside the App Router, where Link is not available */}
          <a
            href="/en"
            style={{
              display: 'inline-block',
              marginTop: 20,
              padding: '10px 20px',
              background: '#2563eb',
              color: 'white',
              borderRadius: 8,
              textDecoration: 'none',
              fontWeight: 600
            }}
          >
            SmartTools Hub
          </a>
        </div>
      </body>
    </html>
  );
}
