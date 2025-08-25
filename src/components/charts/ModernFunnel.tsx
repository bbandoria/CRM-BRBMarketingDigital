import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';

interface FunnelStep {
  name: string;
  value: number;
  percentage: number;
  color: string;
  description: string;
}

interface ModernFunnelProps {
  steps: FunnelStep[];
  title: string;
  subtitle?: string;
}

export const ModernFunnel: React.FC<ModernFunnelProps> = ({
  steps,
  title,
  subtitle
}) => {
  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50/50 overflow-hidden">
      <CardHeader>
        <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-purple-500 to-pink-600 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          {title}
        </CardTitle>
        {subtitle && (
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Funil */}
          <div className="flex flex-col items-center space-y-4 flex-1">
            {steps.map((step, index) => (
              <div
                key={step.name}
                className={`w-full transition-all duration-500 ease-out transform hover:scale-105 ${
                  index === 0 ? 'max-w-4xl' :
                  index === 1 ? 'max-w-3xl' :
                  index === 2 ? 'max-w-2xl' :
                  index === 3 ? 'max-w-xl' :
                  'max-w-lg'
                }`}
                style={{
                  animationDelay: `${index * 200}ms`,
                  animation: 'fadeInUp 0.6s ease-out forwards'
                }}
              >
                <div 
                  className="rounded-lg p-6 text-white text-center relative overflow-hidden group"
                  style={{
                    background: `linear-gradient(135deg, ${step.color} 0%, ${step.color}dd 100%)`,
                    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)'
                  }}
                >
                  {/* Efeito de brilho no hover */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform -skew-x-12 -translate-x-full group-hover:translate-x-full" />
                  
                  <div className="relative z-10">
                    <div className="text-3xl font-bold mb-2 animate-pulse">
                      {step.value}
                    </div>
                    <div className="text-lg font-semibold mb-1">{step.name}</div>
                    <div className="text-sm opacity-90">{step.percentage.toFixed(1)}%</div>
                  </div>
                  
                  {/* Seta para o próximo passo */}
                  {index < steps.length - 1 && (
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2">
                      <div 
                        className="w-0 h-0 border-l-8 border-r-8 border-t-8 border-transparent"
                        style={{ borderTopColor: step.color }}
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          
          {/* Legenda */}
          <div className="flex flex-col space-y-4 lg:w-64">
            <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-gradient-to-r from-purple-500 to-pink-600" />
              Significado das Cores:
            </h4>
            <div className="space-y-3">
              {steps.map((step, index) => (
                <div 
                  key={step.name}
                  className="flex items-center gap-3 p-3 rounded-lg bg-white/50 backdrop-blur-sm border border-gray-100 hover:bg-white/80 transition-all duration-200 group"
                  style={{
                    animationDelay: `${(index + steps.length) * 100}ms`,
                    animation: 'fadeInRight 0.6s ease-out forwards'
                  }}
                >
                  <div 
                    className="w-4 h-4 rounded-full shadow-sm"
                    style={{ backgroundColor: step.color }}
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors">
                      {step.description}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
      
      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fadeInRight {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </Card>
  );
};

// Componente de loading elegante para o funil
export const FunnelSkeleton: React.FC = () => {
  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50/50 overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gray-200 animate-pulse" />
          <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex flex-col items-center space-y-4 flex-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className={`w-full ${
                  i === 1 ? 'max-w-4xl' :
                  i === 2 ? 'max-w-3xl' :
                  i === 3 ? 'max-w-2xl' :
                  i === 4 ? 'max-w-xl' :
                  'max-w-lg'
                }`}
              >
                <div className="rounded-lg p-6 bg-gray-200 animate-pulse">
                  <div className="h-8 bg-gray-300 rounded mb-2 animate-pulse" />
                  <div className="h-6 bg-gray-300 rounded mb-1 animate-pulse" />
                  <div className="h-4 bg-gray-300 rounded w-16 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
          <div className="lg:w-64 space-y-3">
            <div className="h-6 w-32 bg-gray-200 rounded animate-pulse" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-gray-100 animate-pulse">
                <div className="w-4 h-4 rounded-full bg-gray-300" />
                <div className="h-4 bg-gray-300 rounded flex-1" />
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
