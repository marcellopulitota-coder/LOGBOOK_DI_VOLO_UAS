import React, { useState, useEffect } from 'react';
import type { FlightLog } from '../types';

interface FlightFormModalProps {
  log: FlightLog | null;
  onSave: (log: FlightLog) => void;
  onClose: () => void;
}

const FlightFormModal: React.FC<FlightFormModalProps> = ({ log, onSave, onClose }) => {
  const [formData, setFormData] = useState<Omit<FlightLog, 'id'>>({
    flightDate: new Date().toISOString().split('T')[0],
    location: '',
    takeoffTime: '',
    landingTime: '',
    batteryNumber: '',
    aircraftName: '',
  });

  const isEditing = log !== null;

  useEffect(() => {
    if (isEditing) {
      setFormData({
        flightDate: log.flightDate,
        location: log.location,
        takeoffTime: log.takeoffTime,
        landingTime: log.landingTime,
        batteryNumber: log.batteryNumber,
        aircraftName: log.aircraftName,
      });
    } else {
      // Reset form for new entry
      setFormData({
        flightDate: new Date().toISOString().split('T')[0],
        location: '',
        takeoffTime: '',
        landingTime: '',
        batteryNumber: '',
        aircraftName: '',
      });
    }
  }, [log, isEditing]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.landingTime && formData.takeoffTime && formData.landingTime <= formData.takeoffTime) {
        alert("L'orario di atterraggio non può essere precedente o uguale a quello di decollo.");
        return;
    }
    onSave({
      ...formData,
      id: log?.id || '', // id will be set in App.tsx for new logs
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 w-full max-w-lg">
        <h2 className="text-2xl font-bold text-brand-gray-900 mb-6">{isEditing ? 'Modifica Volo' : 'Aggiungi Nuovo Volo'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-brand-gray-600 mb-1" htmlFor="flightDate">Data Volo</label>
              <input type="date" id="flightDate" name="flightDate" value={formData.flightDate} onChange={handleChange} required className="w-full px-3 py-2 border border-brand-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue text-brand-ochre" />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-gray-600 mb-1" htmlFor="location">Luogo</label>
              <input type="text" id="location" name="location" value={formData.location} onChange={handleChange} required className="w-full px-3 py-2 border border-brand-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue text-brand-ochre" placeholder="Es. Campo di volo"/>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-gray-600 mb-1" htmlFor="takeoffTime">Ora Decollo</label>
              <input type="time" id="takeoffTime" name="takeoffTime" value={formData.takeoffTime} onChange={handleChange} required className="w-full px-3 py-2 border border-brand-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue text-brand-ochre" />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-gray-600 mb-1" htmlFor="landingTime">Ora Atterraggio</label>
              <input type="time" id="landingTime" name="landingTime" value={formData.landingTime} onChange={handleChange} required className="w-full px-3 py-2 border border-brand-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue text-brand-ochre" />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-gray-600 mb-1" htmlFor="batteryNumber">Numero Batteria</label>
              <input type="text" id="batteryNumber" name="batteryNumber" value={formData.batteryNumber} onChange={handleChange} required className="w-full px-3 py-2 border border-brand-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue text-brand-ochre" placeholder="Es. B01"/>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-gray-600 mb-1" htmlFor="aircraftName">Nome Aeromobile</label>
              <input type="text" id="aircraftName" name="aircraftName" value={formData.aircraftName} onChange={handleChange} required className="w-full px-3 py-2 border border-brand-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-blue focus:border-brand-blue text-brand-ochre" placeholder="Es. Mavic 3"/>
            </div>
          </div>
          <div className="flex justify-end space-x-3 mt-8">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-brand-gray-200 text-brand-gray-800 rounded-md hover:bg-brand-gray-300 transition-colors">Annulla</button>
            <button type="submit" className="px-4 py-2 bg-brand-blue text-white rounded-md hover:bg-opacity-90 transition-colors">Salva</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FlightFormModal;
