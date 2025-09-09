"use client";
import { OnChainDomain, DomainScore } from '@/types/domain';
import { TrendingUp, Clock, Target, Brain, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { springHover } from '@/lib/motion';

interface DomainCardProps {
  domain: OnChainDomain;
  score?: DomainScore;
  className?: string;
}

export function DomainCard({ domain, score, className = '' }: DomainCardProps) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getScoreBackground = (score: number) => {
    if (score >= 80) return 'bg-green-100 border-green-200';
    if (score >= 60) return 'bg-yellow-100 border-yellow-200';
    return 'bg-red-100 border-red-200';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95, rotateX: 10, filter: 'blur(4px)' }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        rotateX: 0,
        filter: 'blur(0px)',
        transition: { type: "spring", stiffness: 120, damping: 15, duration: 0.6 }
      }}
      exit={{ opacity: 0, y: -10, scale: 0.95, filter: 'blur(2px)' }}
      whileHover={{
        y: -2,
        scale: 1.02,
        rotateY: 2,
        boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
        transition: { type: "spring" as const, stiffness: 200, damping: 15 }
      }}
      whileTap={springHover.whileTap}
      className={`bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow p-6 will-change-transform ${className}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">
            {domain.name}.{domain.tld}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Owner: {domain.owner.slice(0, 6)}...{domain.owner.slice(-4)}
          </p>
        </div>

        {score && (
          <div className={`px-3 py-1 rounded-full border ${getScoreBackground(score.overall)}`}>
            <div className="flex items-center space-x-2">
              <Star className="w-4 h-4" />
              <span className={`font-medium ${getScoreColor(score.overall)}`}>
                {score.overall}/100
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Price and Status */}
      <div className="flex items-center space-x-4 mb-4">
        {domain.price && (
          <div className="flex items-center space-x-2">
            <span className="text-2xl font-bold text-gray-900">
              {domain.price} {domain.currency}
            </span>
            {domain.isForSale && (
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                For Sale
              </span>
            )}
          </div>
        )}

        {domain.expirationDate && (
          <div className="flex items-center space-x-1 text-gray-500">
            <Clock className="w-4 h-4" />
            <span className="text-sm">
              Expires {domain.expirationDate.toLocaleDateString()}
            </span>
          </div>
        )}
      </div>

      {/* AI Score Breakdown */}
      {score && (
        <div className="space-y-3 mb-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center space-x-2 text-sm text-gray-600">
              <Brain className="w-4 h-4" />
              <span>Brandability</span>
            </span>
            <div className="flex items-center space-x-2">
              <div className="w-20 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{ width: `${score.brandability}%` }}
                />
              </div>
              <span className="text-sm font-medium text-gray-700">
                {score.brandability}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center space-x-2 text-sm text-gray-600">
              <Target className="w-4 h-4" />
              <span>Memorability</span>
            </span>
            <div className="flex items-center space-x-2">
              <div className="w-20 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-purple-500 h-2 rounded-full"
                  style={{ width: `${score.memorability}%` }}
                />
              </div>
              <span className="text-sm font-medium text-gray-700">
                {score.memorability}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Industry Tags */}
      {score?.suggestedIndustries && (
        <div className="mb-4">
          <div className="flex flex-wrap gap-2">
            {score.suggestedIndustries.slice(0, 3).map((industry) => (
              <span
                key={industry}
                className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-md"
              >
                {industry}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex space-x-3 pt-4 border-t border-gray-100">
        <motion.button
          whileHover={{ scale: 1.05, backgroundColor: '#1d4ed8' }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.15 }}
          className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md text-sm font-medium"
        >
          View Details
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05, backgroundColor: '#e5e7eb' }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.15 }}
          className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-md text-sm font-medium"
        >
          Set Alert
        </motion.button>
      </div>

      {/* Recent Activity Indicator */}
      {domain.transactionHistory.length > 0 && (
        <div className="flex items-center justify-center mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center space-x-1 text-xs text-gray-500">
            <TrendingUp className="w-3 h-3" />
            <span>Recent activity</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}