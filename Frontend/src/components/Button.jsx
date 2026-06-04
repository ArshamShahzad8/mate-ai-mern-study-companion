export default function Button({ children, variant = 'primary', className = '', ...props }) {
  return (
    <button className={`btn btn-${variant} ${className}`} {...props}>
      <span className="btn-shine" />
      {children}
    </button>
  );
}
