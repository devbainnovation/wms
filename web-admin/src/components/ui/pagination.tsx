'use client';

import React from 'react';
import { Button } from './button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalElements?: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function Pagination({
  currentPage,
  totalPages,
  totalElements,
  pageSize = 10,
  onPageChange,
  disabled = false,
}: PaginationProps) {
  if (totalPages <= 1 && (!totalElements || totalElements <= pageSize)) {
    return null;
  }

  const startElement = currentPage * pageSize + 1;
  const endElement = totalElements ? Math.min((currentPage + 1) * pageSize, totalElements) : undefined;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-2">
      <div className="text-xs text-slate-500 font-medium">
        {totalElements !== undefined ? (
          <>
            Showing <span className="font-bold text-slate-700">{startElement}</span> to{' '}
            <span className="font-bold text-slate-700">{endElement}</span> of{' '}
            <span className="font-bold text-slate-700">{totalElements}</span> entries
          </>
        ) : (
          <>
            Page <span className="font-bold text-slate-700">{currentPage + 1}</span> of{' '}
            <span className="font-bold text-slate-700">{totalPages}</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === 0 || disabled}
          onClick={() => onPageChange(currentPage - 1)}
          leftIcon={<ChevronLeft size={16} />}
        >
          Previous
        </Button>

        <span className="px-3 py-1 text-xs font-bold rounded-lg bg-teal-50 text-teal-700 border border-teal-200">
          {currentPage + 1} / {Math.max(1, totalPages)}
        </span>

        <Button
          variant="outline"
          size="sm"
          disabled={currentPage + 1 >= totalPages || disabled}
          onClick={() => onPageChange(currentPage + 1)}
          rightIcon={<ChevronRight size={16} />}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
