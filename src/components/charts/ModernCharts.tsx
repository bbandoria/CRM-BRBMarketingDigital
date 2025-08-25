import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Area, ReferenceLine } from 'recharts';
import { TrendingUp, Users, Target, DollarSign } from 'lucide-react';

// Paleta de cores moderna
const MODERN_COLORS = {
  primary: '#3b82f6',
  secondary: '#10b981',
  accent: '#f59e0b',
  danger: '#ef4444',
  purple: '#8b5cf6',
  pink: '#ec4899',
  indigo: '#6366f1',
  teal: '#14b8a6',
  orange: '#f97316',
  red: '#dc2626',
  green: '#16a34a',
  blue: '#2563eb',
  gray: '#6b7280',
  lightGray: '#f3f4f6'
};

// Gradientes modernos
const GRADIENTS = {
  blue: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  green: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  purple: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  orange: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  red: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  indigo: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'
};

interface ModernPieChartProps {
  data: Array<{ name: string; value: number; color?: string }>;
  title: string;
  subtitle?: string;
  height?: number;
  onClick?: (data: any) => void;
  selectedItem?: string;
}

export const ModernPieChart: React.FC<ModernPieChartProps> = ({
  data,
  title,
  subtitle,
  height = 300,
  onClick,
  selectedItem
}) => {
  const colors = [MODERN_COLORS.primary, MODERN_COLORS.secondary, MODERN_COLORS.accent, MODERN_COLORS.purple, MODERN_COLORS.pink];

  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50/50 overflow-hidden">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center">
            <Users className="w-4 h-4 text-white" />
          </div>
          {title}
        </CardTitle>
        {subtitle && (
          <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
        )}
      </CardHeader>
      <CardContent className="pt-0">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
              onClick={onClick}
              style={{ cursor: onClick ? 'pointer' : 'default' }}
              animationDuration={1000}
              animationBegin={0}
            >
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={selectedItem === entry.name ? MODERN_COLORS.red : (entry.color || colors[index % colors.length])}
                  stroke={selectedItem === entry.name ? MODERN_COLORS.red : 'transparent'}
                  strokeWidth={selectedItem === entry.name ? 2 : 0}
                />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: 'none',
                borderRadius: '12px',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                padding: '12px'
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

interface ModernLineChartProps {
  data: Array<{ periodo: string; taxa: number; total?: number; fechados?: number }>;
  title: string;
  subtitle?: string;
  height?: number;
  color?: string;
  showArea?: boolean;
}

export const ModernLineChart: React.FC<ModernLineChartProps> = ({
  data,
  title,
  subtitle,
  height = 280,
  color = MODERN_COLORS.primary,
  showArea = true
}) => {
  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-blue-50/30 overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              {title}
            </CardTitle>
            {subtitle && (
              <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
            )}
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-blue-600">
              {data.length > 0 ? data[data.length - 1]?.taxa || 0 : 0}%
            </div>
            <div className="text-xs text-gray-500">Taxa Atual</div>
            <div className="text-xs text-gray-500">→ Estável</div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <ResponsiveContainer width="100%" height={height}>
          <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <defs>
              <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={color} stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} vertical={false} />
            <XAxis 
              dataKey="periodo" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 12, fill: '#6b7280' }} 
              dy={10} 
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 12, fill: '#6b7280' }} 
              dx={10} 
              domain={[0, 'dataMax + 5']} 
              tickFormatter={(v) => `${v}%`} 
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: 'none',
                borderRadius: '12px',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                padding: '12px'
              }}
            />
            {showArea && (
              <Area 
                type="monotone" 
                dataKey="taxa" 
                stroke="transparent" 
                fill="url(#colorGradient)" 
              />
            )}
            <Line 
              type="monotone" 
              dataKey="taxa" 
              stroke={color} 
              strokeWidth={3}
              dot={{ fill: color, strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: color, strokeWidth: 2 }}
              animationDuration={1000}
              animationBegin={0}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

interface ModernBarChartProps {
  data: Array<{ name: string; value: number; color?: string }>;
  title: string;
  subtitle?: string;
  height?: number;
  horizontal?: boolean;
}

export const ModernBarChart: React.FC<ModernBarChartProps> = ({
  data,
  title,
  subtitle,
  height = 300,
  horizontal = false
}) => {
  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50/50 overflow-hidden">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-green-500 to-emerald-600 flex items-center justify-center">
            <Target className="w-4 h-4 text-white" />
          </div>
          {title}
        </CardTitle>
        {subtitle && (
          <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
        )}
      </CardHeader>
      <CardContent className="pt-0">
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={data} layout={horizontal ? 'horizontal' : 'vertical'}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
            {horizontal ? (
              <>
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
              </>
            ) : (
              <>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
              </>
            )}
            <Tooltip 
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: 'none',
                borderRadius: '12px',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                padding: '12px'
              }}
            />
            <Bar 
              dataKey="value" 
              fill={MODERN_COLORS.primary}
              radius={[4, 4, 0, 0]}
              animationDuration={1000}
              animationBegin={0}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

interface ModernStatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'red';
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export const ModernStatsCard: React.FC<ModernStatsCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  color,
  trend
}) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    red: 'from-red-500 to-red-600'
  };

  const iconColors = {
    blue: 'text-blue-200',
    green: 'text-green-200',
    purple: 'text-purple-200',
    orange: 'text-orange-200',
    red: 'text-red-200'
  };

  return (
    <Card className={`border-0 shadow-lg bg-gradient-to-br ${colorClasses[color]} text-white overflow-hidden relative group hover:scale-105 transition-transform duration-300`}>
      <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
        <CardTitle className={`text-sm font-medium ${iconColors[color]}`}>
          {title}
        </CardTitle>
        <div className={`p-2 rounded-lg bg-white/20 backdrop-blur-sm ${iconColors[color]}`}>
          {icon}
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="text-2xl font-bold mb-1">{value}</div>
        {subtitle && (
          <p className={`text-xs ${iconColors[color]}`}>{subtitle}</p>
        )}
        {trend && (
          <div className="flex items-center gap-1 mt-2">
            <span className={`text-xs ${trend.isPositive ? 'text-green-200' : 'text-red-200'}`}>
              {trend.isPositive ? '↗' : '↘'} {Math.abs(trend.value)}%
            </span>
            <span className="text-xs opacity-75">vs mês anterior</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
