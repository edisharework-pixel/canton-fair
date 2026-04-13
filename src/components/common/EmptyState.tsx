interface EmptyStateProps {
  message: string;
  icon?: string;
}

const EmptyState = ({ message, icon = '📋' }: EmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-8">
      <span className="text-5xl mb-4">{icon}</span>
      <p className="text-text-muted text-center text-sm leading-relaxed">{message}</p>
    </div>
  );
};

export default EmptyState;
