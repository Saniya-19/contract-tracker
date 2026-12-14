import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import StatusBadge from '../components/common/StatusBadge';
import { CONTRACT_STATUSES, MILESTONE_STATUSES } from '../utils/constants';

describe('StatusBadge', () => {
  test('renders the right label for every contract status', () => {
    for (const [status, config] of Object.entries(CONTRACT_STATUSES)) {
      const { unmount } = render(<StatusBadge status={status} type="contract" />);
      expect(screen.getByText(config.label)).toBeInTheDocument();
      unmount();
    }
  });

  test('renders the right label for every milestone status', () => {
    for (const [status, config] of Object.entries(MILESTONE_STATUSES)) {
      const { unmount } = render(<StatusBadge status={status} type="milestone" />);
      expect(screen.getByText(config.label)).toBeInTheDocument();
      unmount();
    }
  });
});
