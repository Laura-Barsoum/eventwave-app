import React from 'react';
import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { AnimatedAvatar } from './AnimatedAvatar';

interface Review {
  id: number;
  name: string;
  rating: number;
  comment: string;
  date: string;
  avatar: string;
}

const reviews: Review[] = [
  {
    id: 1,
    name: "Sarah Johnson",
    rating: 5,
    comment: "Amazing platform! Found and booked tickets for multiple events easily. The interface is intuitive and the booking process is smooth.",
    date: "2024-02-15",
    avatar: "SJ"
  },
  {
    id: 2,
    name: "Michael Chen",
    rating: 4,
    comment: "Great selection of events and easy to use. Would love to see more filtering options for event categories.",
    date: "2024-02-10",
    avatar: "MC"
  },
  {
    id: 3,
    name: "Emma Thompson",
    rating: 5,
    comment: "The best event booking platform I've used. Customer service is excellent and the ticket delivery is always on time.",
    date: "2024-02-05",
    avatar: "ET"
  },
  {
    id: 4,
    name: "David Wilson",
    rating: 4,
    comment: "Very user-friendly interface. The event recommendations are spot on!",
    date: "2024-02-01",
    avatar: "DW"
  }
];

const cn = (...classes: (string | boolean | undefined)[]) => {
  return classes.filter(Boolean).join(' ');
};

export const Reviews: React.FC<{ theme: 'light' | 'dark' }> = ({ theme }) => {
  return (
    <div className={cn(
      'py-12',
      theme === 'light' ? 'bg-white' : 'bg-gray-800'
    )}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className={cn(
            'text-3xl font-bold mb-4',
            theme === 'light' ? 'text-gray-900' : 'text-white'
          )}>
            What Our Users Say
          </h2>
          <p className={cn(
            'text-lg',
            theme === 'light' ? 'text-gray-600' : 'text-gray-300'
          )}>
            Join thousands of satisfied event-goers
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {reviews.map((review) => (
            <motion.div
              key={review.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className={cn(
                'rounded-xl p-6',
                theme === 'light' 
                  ? 'bg-gray-50 border border-gray-200' 
                  : 'bg-gray-700 border border-gray-600'
              )}
            >
              <div className="flex items-center mb-4">
                <AnimatedAvatar name={review.name} theme={theme} />
                <div className="ml-4">
                  <h3 className={cn(
                    'font-semibold',
                    theme === 'light' ? 'text-gray-900' : 'text-white'
                  )}>
                    {review.name}
                  </h3>
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          'w-4 h-4',
                          i < review.rating
                            ? theme === 'light'
                              ? 'text-yellow-400'
                              : 'text-yellow-500'
                            : theme === 'light'
                              ? 'text-gray-300'
                              : 'text-gray-600'
                        )}
                        fill={i < review.rating ? 'currentColor' : 'none'}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <p className={cn(
                'text-sm mb-4',
                theme === 'light' ? 'text-gray-600' : 'text-gray-300'
              )}>
                {review.comment}
              </p>
              <p className={cn(
                'text-xs',
                theme === 'light' ? 'text-gray-500' : 'text-gray-400'
              )}>
                {new Date(review.date).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}; 