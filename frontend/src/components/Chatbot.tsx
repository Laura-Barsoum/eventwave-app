import React, { useState } from 'react';
import { MessageSquare, X, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../utils/cn';

interface FAQ {
  question: string;
  answer: string;
}

const faqs: FAQ[] = [
  {
    question: "How do I book an event?",
    answer: "To book an event, simply browse our events page, select the event you're interested in, choose your ticket type and quantity, and proceed to checkout. You'll need to be signed in to complete the booking."
  },
  {
    question: "Can I cancel my booking?",
    answer: "Yes, you can cancel your booking up to 48 hours before the event. Go to 'My Bookings' and select the event you wish to cancel. Please note that cancellation fees may apply."
  },
  {
    question: "How do I get my tickets?",
    answer: "After successful booking, your tickets will be available in your account under 'My Bookings'. You can either print them or show them on your mobile device at the event."
  },
  {
    question: "What payment methods do you accept?",
    answer: "We accept all major credit cards, PayPal, and Apple Pay. All payments are secure and encrypted."
  },
  {
    question: "How do I get event recommendations?",
    answer: "Our system automatically recommends events based on your booking history and preferences. You can find personalized recommendations in the 'Recommendations' section."
  }
];

interface ChatbotProps {
  theme: 'light' | 'dark';
}

export const Chatbot: React.FC<ChatbotProps> = ({ theme }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={cn(
              'w-80 rounded-lg shadow-xl mb-4',
              theme === 'light' ? 'bg-white' : 'bg-gray-800',
              'border border-gray-200 dark:border-gray-700'
            )}
          >
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center">
                <h3 className={`font-semibold ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>
                  How can we help?
                </h3>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                >
                  <X className={`w-5 h-5 ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`} />
                </button>
              </div>
            </div>
            <div className="p-4 max-h-96 overflow-y-auto">
              {faqs.map((faq, index) => (
                <div
                  key={index}
                  className={`mb-4 last:mb-0 ${
                    theme === 'light' ? 'bg-gray-50' : 'bg-gray-700'
                  } rounded-lg`}
                >
                  <button
                    onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                    className="w-full p-4 flex justify-between items-center"
                  >
                    <span className={`text-left font-medium ${
                      theme === 'light' ? 'text-gray-900' : 'text-white'
                    }`}>
                      {faq.question}
                    </span>
                    {expandedFaq === index ? (
                      <ChevronUp className={`w-5 h-5 ${
                        theme === 'light' ? 'text-gray-500' : 'text-gray-400'
                      }`} />
                    ) : (
                      <ChevronDown className={`w-5 h-5 ${
                        theme === 'light' ? 'text-gray-500' : 'text-gray-400'
                      }`} />
                    )}
                  </button>
                  <AnimatePresence>
                    {expandedFaq === index && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <p className={`px-4 pb-4 ${
                          theme === 'light' ? 'text-gray-600' : 'text-gray-300'
                        }`}>
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'p-4 rounded-full shadow-lg',
          theme === 'light'
            ? 'bg-orange-500 hover:bg-orange-600'
            : 'bg-orange-600 hover:bg-orange-700',
          'text-white transition-colors'
        )}
      >
        <MessageSquare className="w-6 h-6" />
      </button>
    </div>
  );
}; 