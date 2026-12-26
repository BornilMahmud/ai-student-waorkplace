import { Tabs, type TabItem } from './ui';

export type SectionTab = TabItem;

export default function SectionTabs({ tabs }: { tabs: SectionTab[] }) {
  return <Tabs items={tabs} />;
}
