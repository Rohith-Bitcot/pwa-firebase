export default function OfflinePage() {
  return (
    <div style={{maxWidth:720, margin:'0 auto', padding:'24px', color:'var(--foreground)'}}>
      <h1 style={{marginTop:0, color:'var(--foreground)'}}>You are offline</h1>
      <p style={{color:'var(--foreground)'}}>
        It looks like there is no internet connection. You can still browse cached pages.
        Once you are back online, full functionality will be restored.
      </p>
    </div>
  );
}


