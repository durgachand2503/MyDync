import { describe, expect, it } from 'vitest';
import {
  SYNC_CONFLICT_RULES,
  SYNC_TABLES,
  computeBackoffDelay,
  mergeServerRow,
} from './engine';
import type { Task } from '@/types';

const baseMeta = {
  user_id: 'u1',
  created_at: '2027-01-01T00:00:00.000Z',
  updated_at: '2027-01-01T08:00:00.000Z',
  deleted_at: null,
};

describe('Phase 3: Reliable sync rules & backoff', () => {
  it('exposes explicit conflict rules and parent-before-child table order', () => {
    expect(SYNC_CONFLICT_RULES.pendingLocalMutation).toBe('local_wins');
    expect(SYNC_CONFLICT_RULES.deletions).toBe('explicit_soft_delete_via_outbox');
    expect(SYNC_TABLES.indexOf('habits')).toBeLessThan(SYNC_TABLES.indexOf('habit_logs'));
    expect(SYNC_TABLES.indexOf('transaction_categories')).toBeLessThan(
      SYNC_TABLES.indexOf('transactions'),
    );
    expect(SYNC_TABLES.indexOf('budgets')).toBeLessThan(SYNC_TABLES.indexOf('budget_items'));
  });

  it('computes bounded exponential backoff with jitter capped at 30s', () => {
    expect(computeBackoffDelay(1, 0.5)).toBe(2000);
    expect(computeBackoffDelay(2, 0.5)).toBe(4000);
    expect(computeBackoffDelay(3, 0.5)).toBe(8000);
    expect(computeBackoffDelay(4, 0.5)).toBe(16000);
    expect(computeBackoffDelay(5, 0.5)).toBe(30000);
    expect(computeBackoffDelay(99, 1)).toBeLessThanOrEqual(30000);
    expect(computeBackoffDelay(1, 0)).toBe(1700);
  });

  it('protects unsynced local edits and soft-deletes even against newer server rows', () => {
    const local: Task = {
      id: 't1',
      title: 'Edited offline',
      notes: '',
      priority: 'high',
      due_at: null,
      subject_id: null,
      status: 'todo',
      sort_order: 0,
      completed_at: null,
      remind_at: null,
      ...baseMeta,
      updated_at: '2027-01-01T09:00:00.000Z',
    };
    const server: Task = {
      ...local,
      title: 'Other device edit',
      updated_at: '2027-01-01T10:00:00.000Z',
    };
    expect(
      mergeServerRow({ table: 'tasks', local, server, hasPendingOutbox: true }).winner,
    ).toBe('local');
    expect(
      mergeServerRow({ table: 'tasks', local, server, hasPendingOutbox: false }).winner,
    ).toBe('server');
  });

  it('applies explicit server soft-deletions only when local has no pending mutation', () => {
    const local: Task = {
      id: 't2',
      title: 'Active task',
      notes: '',
      priority: 'low',
      due_at: null,
      subject_id: null,
      status: 'todo',
      sort_order: 0,
      completed_at: null,
      remind_at: null,
      ...baseMeta,
      updated_at: '2027-01-01T08:00:00.000Z',
    };
    const serverDeleted: Task = {
      ...local,
      deleted_at: '2027-01-01T09:00:00.000Z',
      updated_at: '2027-01-01T09:00:00.000Z',
    };
    expect(
      mergeServerRow({ table: 'tasks', local, server: serverDeleted, hasPendingOutbox: true }).row
        .deleted_at,
    ).toBeNull();
    expect(
      mergeServerRow({ table: 'tasks', local, server: serverDeleted, hasPendingOutbox: false }).row
        .deleted_at,
    ).toBe('2027-01-01T09:00:00.000Z');
  });
});
