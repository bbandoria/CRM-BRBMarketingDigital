import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  size = 'md', 
  color = '#3b82f6' 
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <div className={`${sizeClasses[size]} animate-spin`}>
      <svg
        className="w-full h-full"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          className="opacity-25"
          style={{ color }}
        />
        <path
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          fill="currentColor"
          style={{ color }}
        />
      </svg>
    </div>
  );
};

interface LoadingCardProps {
  title?: string;
  lines?: number;
  height?: number;
}

export const LoadingCard: React.FC<LoadingCardProps> = ({ 
  title = true, 
  lines = 3, 
  height = 200 
}) => {
  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50/50 overflow-hidden">
      <CardContent className="p-6" style={{ height }}>
        {title && (
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-gray-200 animate-pulse" />
            <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
          </div>
        )}
        <div className="space-y-4">
          {Array.from({ length: lines }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full bg-gray-200 animate-pulse" />
              <div className="h-4 bg-gray-200 rounded flex-1 animate-pulse" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

interface LoadingGridProps {
  rows?: number;
  cols?: number;
}

export const LoadingGrid: React.FC<LoadingGridProps> = ({ rows = 3, cols = 3 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: rows * cols }).map((_, i) => (
        <LoadingCard key={i} lines={Math.floor(Math.random() * 4) + 2} />
      ))}
    </div>
  );
};

interface LoadingTableProps {
  rows?: number;
  cols?: number;
}

export const LoadingTable: React.FC<LoadingTableProps> = ({ rows = 5, cols = 4 }) => {
  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50/50 overflow-hidden">
      <CardContent className="p-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 rounded-lg bg-gray-200 animate-pulse" />
          <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
        </div>
        
        {/* Table */}
        <div className="space-y-3">
          {/* Table Header */}
          <div className="grid grid-cols-4 gap-4 pb-3 border-b border-gray-200">
            {Array.from({ length: cols }).map((_, i) => (
              <div key={i} className="h-4 bg-gray-200 rounded animate-pulse" />
            ))}
          </div>
          
          {/* Table Rows */}
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <div key={rowIndex} className="grid grid-cols-4 gap-4 py-3">
              {Array.from({ length: cols }).map((_, colIndex) => (
                <div key={colIndex} className="h-4 bg-gray-200 rounded animate-pulse" />
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

interface LoadingChartProps {
  type?: 'line' | 'bar' | 'pie';
  height?: number;
}

export const LoadingChart: React.FC<LoadingChartProps> = ({ 
  type = 'line', 
  height = 300 
}) => {
  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50/50 overflow-hidden">
      <CardContent className="p-6" style={{ height }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gray-200 animate-pulse" />
            <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="h-8 w-24 bg-gray-200 rounded animate-pulse" />
        </div>
        
        {/* Chart Area */}
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full h-48 bg-gray-100 rounded-lg animate-pulse flex items-center justify-center">
            <div className="text-gray-400 text-sm">Carregando gráfico...</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

interface LoadingOverlayProps {
  message?: string;
  showSpinner?: boolean;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ 
  message = 'Carregando...', 
  showSpinner = true 
}) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-8 shadow-2xl flex flex-col items-center gap-4">
        {showSpinner && <LoadingSpinner size="lg" />}
        <p className="text-gray-600 font-medium">{message}</p>
      </div>
    </div>
  );
};

// Skeleton para cards de estatísticas
export const StatsCardSkeleton: React.FC = () => {
  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white overflow-hidden">
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="h-4 w-24 bg-blue-200 rounded animate-pulse" />
          <div className="w-8 h-8 rounded-lg bg-blue-200 animate-pulse" />
        </div>
        <div className="h-8 w-16 bg-blue-200 rounded mb-2 animate-pulse" />
        <div className="h-3 w-32 bg-blue-200 rounded animate-pulse" />
      </div>
    </Card>
  );
};

// Skeleton para lista de leads
export const LeadsListSkeleton: React.FC = () => {
  return (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between p-4 bg-white rounded-lg border shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse" />
            <div className="space-y-2">
              <div className="h-4 w-32 bg-gray-200 rounded animate-pulse" />
              <div className="h-3 w-24 bg-gray-200 rounded animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-20 bg-gray-200 rounded animate-pulse" />
            <div className="h-8 w-24 bg-gray-200 rounded animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
};
