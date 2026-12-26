import { NavLink } from 'react-router-dom';

export interface SectionTab {
  label: string;
  to: string;
}

export default function SectionTabs({ tabs }: { tabs: SectionTab[] }) {
  return (
    <div className="flex flex-wrap gap-2 border-b border-neutral-300 pb-3">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end
          className={({ isActive }) =>
            `border px-3 py-1.5 text-sm ${
              isActive
                ? 'border-black bg-black text-white'
                : 'border-neutral-300 bg-white text-black hover:bg-neutral-100'
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
  );
}
