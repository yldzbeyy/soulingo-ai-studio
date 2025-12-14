
import React from 'react';
import { AppScreen } from '../types';
import { Home, Mic, Speaker, BookOpen, History, Settings, FileText } from 'lucide-react';

interface NavigationProps {
  currentScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
}

const Navigation: React.FC<NavigationProps> = ({ currentScreen, onNavigate }) => {
  const navItems = [
    { id: AppScreen.HOME, icon: Home, label: 'Ana Sayfa' },
    { id: AppScreen.HISTORY, icon: History, label: 'Geçmiş' },
    { id: AppScreen.SETTINGS, icon: Settings, label: 'Ayarlar' },
  ];

  return (
    <div className="absolute bottom-0 left-0 right-0 glass-panel border-t border-slate-200 pb-6 pt-4 px-6 z-50">
      <div className="flex justify-around items-center">
        {navItems.map((item) => {
          const isActive = currentScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl transition-all duration-300 ${
                isActive 
                  ? 'text-blue-600 bg-blue-50 scale-105' 
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <item.icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[11px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Navigation;
