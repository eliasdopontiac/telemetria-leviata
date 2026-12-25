import React from 'react';
import { Gauge, ChartLineUp, MapTrifold, Terminal } from '@phosphor-icons/react';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';

export default function NavigationTabs({ activeTab, onTabChange }) {
  const tabs = [
    { id: 'cockpit', label: 'Cockpit Ao Vivo', icon: Gauge },
    { id: 'charts', label: 'Análise de Desempenho', icon: ChartLineUp },
    { id: 'map', label: 'Mapa & Raia', icon: MapTrifold },
    { id: 'diagnostics', label: 'Diagnósticos & Pacotes', icon: Terminal }
  ];

  return (
    <div className="flex items-center justify-center mb-6">
      <Tabs value={activeTab} onValueChange={onTabChange}>
        <TabsList>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabsTrigger key={tab.id} value={tab.id} active={activeTab === tab.id}>
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>
    </div>
  );
}
