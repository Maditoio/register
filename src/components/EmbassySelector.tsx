import { useState } from 'react';
import { EMBASSIES, getCurrentEmbassy, setCurrentEmbassy, getEmbassyConfig } from '../config/embassies';

interface EmbassySelectorProps {
  onSelect: (code: string) => void;
}

const EmbassySelector = ({ onSelect }: EmbassySelectorProps) => {
  const [selectedEmbassy, setSelectedEmbassy] = useState(getCurrentEmbassy());
  const currentConfig = getEmbassyConfig(selectedEmbassy);

  const handleSelect = (code: string) => {
    setSelectedEmbassy(code);
    setCurrentEmbassy(code);
    onSelect(code);
  };

  return (
    <div className="embassy-selector-overlay">
      <div className="embassy-selector-modal">
        <div className="embassy-selector-header">
          <h2>Select Your Embassy</h2>
          <p>Choose your embassy to access the visitor registration system</p>
        </div>
        
        <div className="embassy-grid">
          {EMBASSIES.map((embassy) => (
            <button
              key={embassy.code}
              className={`embassy-card ${selectedEmbassy === embassy.code ? 'selected' : ''}`}
              onClick={() => handleSelect(embassy.code)}
            >
              <div className="embassy-flag">🏛️</div>
              <div className="embassy-name">{embassy.country}</div>
              <div className="embassy-full-name">{embassy.name}</div>
            </button>
          ))}
        </div>

        {currentConfig && (
          <div className="embassy-selector-footer">
            <button 
              className="embassy-confirm-btn"
              onClick={() => onSelect(selectedEmbassy)}
            >
              Continue to {currentConfig.country} Embassy
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmbassySelector;
