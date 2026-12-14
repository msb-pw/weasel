import { ItemList } from '@weasel-js/ui/components/ItemList';
import { SidebarPanel } from '@weasel-js/ui/components/SidebarPanel';
import { Tab, TabList, TabPanel, Tabs } from '@weasel-js/ui/components/Tabs';
import { useRegistryRows, type RegistryRows, type Row } from './reflect';

/** The panel's tabs, in order: one list each. */
const TABS: readonly { id: keyof RegistryRows; name: string }[] = [
  { id: 'actions', name: 'Actions' },
  { id: 'tools', name: 'Tools' },
  { id: 'bindings', name: 'Bindings' },
];

/** One registry's rows as the kit's item list: a name in code, its label, and a note in a quieter voice. Nothing in
 *  it is selected or pressed, so the list is a plain list. */
function RowList({ name, rows }: { name: string; rows: readonly Row[] }) {
  return (
    <ItemList
      className="registry-list"
      containerProps={{ 'aria-label': name }}
      empty="Nothing registered"
      rows={rows.map((row) => ({
        id: row.key,
        label: (
          <span className="registry-row">
            <code>{row.name}</code>
            <span className="registry-label">{row.label}</span>
            <span className="registry-note">{row.note}</span>
          </span>
        ),
      }))}
    />
  );
}

/** The registry inspector: what the canvas beside it holds, one tab per kind of registration. It takes nothing from
 *  the app: every row is read from the engine, so a registration made anywhere shows here at once. */
export function RegistryPanel() {
  const rows = useRegistryRows();
  return (
    <SidebarPanel title="Registry" fill>
      <Tabs className="registry-tabs" defaultSelectedKey="actions">
        <TabList aria-label="Registry">
          {TABS.map((tab) => <Tab key={tab.id} id={tab.id}>{tab.name}</Tab>)}
        </TabList>
        {/* A panel is mounted only while its tab is the open one. */}
        {TABS.map((tab) => (
          <TabPanel key={tab.id} id={tab.id} className="registry-tab">
            <RowList name={tab.name} rows={rows[tab.id]} />
          </TabPanel>
        ))}
      </Tabs>
    </SidebarPanel>
  );
}
