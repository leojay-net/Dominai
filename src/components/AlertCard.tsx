"use client";
import { IntelligentAlert } from '@/types/domain';
import { AlertTriangle, TrendingUp, Clock, Brain } from 'lucide-react';
import { motion } from 'framer-motion';

interface AlertCardProps {
  alert: IntelligentAlert;
  onDismiss?: (alertId: string) => void;
  onViewDetails?: (alertId: string) => void;
}

export function AlertCard({ alert, onDismiss, onViewDetails }: AlertCardProps) {
  const getUrgencyIcon = (urgency: string) => {
    switch (urgency) {
      case 'high':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'medium':
        return <TrendingUp className="w-5 h-5 text-yellow-500" />;
      default:
        return <Brain className="w-5 h-5 text-blue-500" />;
    }
  };

  const getUrgencyStyle = (urgency: string) => {
    switch (urgency) {
      case 'high':
        return 'border-l-red-500 bg-red-50';
      case 'medium':
        return 'border-l-yellow-500 bg-yellow-50';
      default:
        return 'border-l-blue-500 bg-blue-50';
    }
  };

  const getAlertTypeIcon = (type: string) => {
    switch (type) {
      case 'new_listing':
        return '🏷️';
      case 'price_drop':
        return '📉';
      case 'expiration_soon':
        return '⏰';
      case 'undervalued':
        return '💎';
      case 'ai_recommendation':
        return '🤖';
      default:
        return '🔔';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.9, rotateX: 15, filter: 'blur(8px)' }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        rotateX: 0,
        filter: 'blur(0px)',
        transition: { duration: 0.8, ease: [0.23, 1, 0.32, 1] }
      }}
      exit={{ opacity: 0, y: -20, scale: 0.9, rotateX: -10, filter: 'blur(4px)' }}
      whileHover={{
        y: -8,
        scale: 1.02,
        rotateY: 2,
        boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
        transition: { type: "spring" as const, stiffness: 400, damping: 25 }
      }}
      whileTap={{ scale: 0.98 }}
      className={`bg-white rounded-lg border-l-4 shadow-sm p-6 will-change-transform ${getUrgencyStyle(alert.urgency)}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          >
            {getUrgencyIcon(alert.urgency)}
          </motion.div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {getAlertTypeIcon(alert.alertType)} {alert.domain.name}.{alert.domain.tld}
            </h3>
            <p className="text-sm text-gray-500">
              {alert.timestamp.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full capitalize">
            {alert.urgency} Priority
          </span>
        </div>
      </div>

      {/* AI Generated Message */}
      <div className="mb-4 p-4 bg-white rounded-lg border border-gray-200">
        <p className="text-gray-800 leading-relaxed">
          {alert.message}
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
          <div className="text-xl font-bold text-blue-600">
            {alert.profile.score.overall}
          </div>
          <div className="text-sm text-gray-500">AI Score</div>
        </div>

        <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
          <div className="text-xl font-bold text-green-600">
            {alert.domain.price || 'N/A'}
          </div>
          <div className="text-sm text-gray-500">Price (ETH)</div>
        </div>

        <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
          <div className="text-xl font-bold text-purple-600">
            {alert.profile.score.brandability}
          </div>
          <div className="text-sm text-gray-500">Brandability</div>
        </div>

        <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
          <div className="text-xl font-bold text-orange-600">
            {alert.profile.estimatedValue.min}-{alert.profile.estimatedValue.max}
          </div>
          <div className="text-sm text-gray-500">Est. Value</div>
        </div>
      </div>

      {/* Investment Thesis */}
      <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
        <h4 className="text-sm font-semibold text-blue-900 mb-2 flex items-center">
          <Brain className="w-4 h-4 mr-2" />
          AI Investment Thesis
        </h4>
        <p className="text-blue-800 text-sm leading-relaxed">
          {alert.profile.investmentThesis}
        </p>
      </div>

      {/* Industries */}
      {alert.profile.score.suggestedIndustries && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Suggested Industries:</h4>
          <div className="flex flex-wrap gap-2">
            {alert.profile.score.suggestedIndustries.slice(0, 4).map((industry) => (
              <span
                key={industry}
                className="px-3 py-1 bg-indigo-100 text-indigo-800 text-xs rounded-full"
              >
                {industry}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200">
        <motion.button
          onClick={() => onViewDetails?.(alert.id)}
          whileHover={{ scale: 1.05, backgroundColor: '#1d4ed8' }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.15 }}
          className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md text-sm font-medium"
        >
          View Full Analysis
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05, backgroundColor: '#059669' }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.15 }}
          className="flex-1 bg-green-600 text-white py-2 px-4 rounded-md text-sm font-medium"
        >
          Check Marketplace
        </motion.button>

        <motion.button
          onClick={() => onDismiss?.(alert.id)}
          whileHover={{ scale: 1.05, backgroundColor: '#e5e7eb' }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.15 }}
          className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-md text-sm font-medium"
        >
          Dismiss
        </motion.button>
      </div>

      {/* Timestamp Footer */}
      <div className="flex items-center justify-center mt-4 pt-3 border-t border-gray-100">
        <div className="flex items-center space-x-1 text-xs text-gray-400">
          <Clock className="w-3 h-3" />
          <span>Generated {alert.timestamp.toLocaleTimeString()}</span>
        </div>
      </div>
    </motion.div>
  );
}