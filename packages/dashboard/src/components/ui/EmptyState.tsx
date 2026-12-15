import React from 'react';
import Empty from '../smoothui/empty';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => {
  return (
    <Empty
      icon={icon}
      title={title}
      description={description}
      action={action}
    />
  );
};
