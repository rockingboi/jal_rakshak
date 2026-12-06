import React from 'react';
import { Droplets } from 'lucide-react';

const TEAM_MEMBERS = [
  'Garv Katara',
  'Amisha',
  'Tanisha Goyal',
  'Gargi Lohia',
  'Pravendra Jasawat',
];

export const Footer: React.FC = () => {
  return (
    <footer
      className="border-t py-8"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <span
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Droplets className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
              JalRaksha &mdash; B.Tech CSE Final Year Project (Group G303, GLA University)
            </div>
            <div className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
              Supervisor: <span style={{ color: 'var(--text)' }}>Mr. Rick Chatterjee</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs" style={{ color: 'var(--muted)' }}>
          <span className="font-medium" style={{ color: 'var(--text)' }}>
            Team:
          </span>
          {TEAM_MEMBERS.map((member, idx) => (
            <span key={member}>
              {member}
              {idx < TEAM_MEMBERS.length - 1 ? ' •' : ''}
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
};
