import React from 'react';

interface YearSelectorProps {
  years: number[];
  selectedYear: number | null;
  onYearChange: (year: number | null) => void;
}

const YearSelector: React.FC<YearSelectorProps> = ({ years, selectedYear, onYearChange }) => {
  return (
    <div className="d-flex align-items-center">
        <label htmlFor="year-select" className="form-label me-2 mb-0 fw-normal">Año:</label>
        <select
            id="year-select"
            className="form-select"
            value={selectedYear ?? 'all'}
            onChange={(e) => {
                const value = e.target.value;
                onYearChange(value === 'all' ? null : parseInt(value, 10));
            }}
        >
            <option value="all">Ver Todos</option>
            {years.map(year => (
                <option key={year} value={year}>
                    {`Desde ${year}`}
                </option>
            ))}
        </select>
    </div>
  );
};

export default YearSelector;
