interface PublicLayoutProps {
  readonly children: React.ReactNode;
}

const PublicLayout: React.FC<PublicLayoutProps> = async ({ children }) => {
  return (
    <div style={{paddingBottom: 72}}>
      {children}
    </div>
  )
}

export default PublicLayout;