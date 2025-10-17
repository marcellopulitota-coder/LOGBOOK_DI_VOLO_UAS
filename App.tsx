import React, { useState, useRef } from 'react';
import type { FlightLog } from './types';
import FlightFormModal from './components/FlightFormModal';
import { PlusIcon, UploadIcon, PrintIcon, SearchIcon, SaveIcon } from './components/icons';

const App: React.FC = () => {
  const [flightLogs, setFlightLogs] = useState<FlightLog[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingLog, setEditingLog] = useState<FlightLog | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openModalForNew = () => {
    setEditingLog(null);
    setIsModalOpen(true);
  };

  const openModalForEdit = (log: FlightLog) => {
    setEditingLog(log);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingLog(null);
  };

  const handleSaveLog = (logToSave: FlightLog) => {
    if (editingLog) {
      setFlightLogs(flightLogs.map(log => log.id === logToSave.id ? logToSave : log));
    } else {
      setFlightLogs([...flightLogs, { ...logToSave, id: new Date().toISOString() }]);
    }
    closeModal();
  };

  const handleDeleteLog = (id: string) => {
    if (window.confirm('Sei sicuro di voler eliminare questo volo?')) {
      setFlightLogs(flightLogs.filter(log => log.id !== id));
    }
  };
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const calculateFlightDuration = (takeoff: string, landing: string): number => {
    if (!takeoff || !landing) return 0;
    const takeoffTime = new Date(`1970-01-01T${takeoff}`);
    const landingTime = new Date(`1970-01-01T${landing}`);
    if (landingTime <= takeoffTime) return 0;
    const diff = landingTime.getTime() - takeoffTime.getTime();
    return Math.round(diff / 60000);
  };
  
  const handleSaveToFile = () => {
    const data = JSON.stringify(flightLogs, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'LOGBOOKVOLI.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    alert('Dati salvati con successo nel file LOGBOOKVOLI.json!');
  };

  const handleLoadFromFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const parsedData = JSON.parse(content);

          if (!Array.isArray(parsedData)) {
            throw new Error("Il file JSON non contiene un array.");
          }
          
          // Map and transform data to ensure it conforms to the FlightLog interface
          // This prevents errors if a log from the file is missing some properties
          const transformedLogs: FlightLog[] = parsedData.map((log: any, index: number) => ({
              id: typeof log.id === 'string' && log.id ? log.id : `loaded-${new Date().getTime()}-${index}`,
              flightDate: typeof log.flightDate === 'string' ? log.flightDate : new Date().toISOString().split('T')[0],
              location: typeof log.location === 'string' ? log.location : '',
              takeoffTime: typeof log.takeoffTime === 'string' ? log.takeoffTime : '',
              landingTime: typeof log.landingTime === 'string' ? log.landingTime : '',
              batteryNumber: typeof log.batteryNumber === 'string' ? log.batteryNumber : '',
              aircraftName: typeof log.aircraftName === 'string' ? log.aircraftName : '',
          }));

          setFlightLogs(transformedLogs);
          alert(`Caricati ${transformedLogs.length} voli con successo!`);

        } catch (error) {
          console.error("Errore nel caricamento del file:", error);
          alert("Impossibile caricare il file. Assicurati che sia un file LOGBOOKVOLI.json valido e ben formattato.");
        } finally {
            if (event.target) {
                event.target.value = '';
            }
        }
      };
      reader.readAsText(file);
    }
  };

  const triggerFileLoad = () => {
    fileInputRef.current?.click();
  };

  const handlePrint = () => {
    const selectedAircraft = searchTerm.trim();
    if (!selectedAircraft) {
        alert("Inserisci il nome di un aeromobile nel campo di ricerca per stampare i relativi voli.");
        return;
    }

    const logsToPrint = flightLogs
        .filter(log => (log.aircraftName || '').toLowerCase() === selectedAircraft.toLowerCase())
        .sort((a, b) => new Date(a.flightDate).getTime() - new Date(b.flightDate).getTime());

    if (logsToPrint.length === 0) {
        alert(`Nessun volo trovato per l'aeromobile "${selectedAircraft}".`);
        return;
    }

    const headers = ["Data Volo", "Luogo", "Ora Decollo", "Ora Atterraggio", "Durata Volo (min)", "Numero Batteria", "Nome Aeromobile"];
    let csvContent = [
        headers.join(','),
        ...logsToPrint.map(log => [
            formatDate(log.flightDate),
            `"${log.location.replace(/"/g, '""')}"`, // Escape quotes
            log.takeoffTime,
            log.landingTime,
            calculateFlightDuration(log.takeoffTime, log.landingTime),
            log.batteryNumber,
            log.aircraftName
        ].join(','))
    ].join('\n');

    // --- Summary Calculation ---
    const totalFlights = logsToPrint.length;
    const totalMinutes = logsToPrint.reduce((sum, log) => sum + calculateFlightDuration(log.takeoffTime, log.landingTime), 0);
    
    const batterySummary: { [key: string]: { flights: number, minutes: number } } = {};
    logsToPrint.forEach(log => {
      const battery = log.batteryNumber || 'N/A';
      if (!batterySummary[battery]) {
        batterySummary[battery] = { flights: 0, minutes: 0 };
      }
      batterySummary[battery].flights += 1;
      batterySummary[battery].minutes += calculateFlightDuration(log.takeoffTime, log.landingTime);
    });
    
    // --- Append Summary to CSV ---
    csvContent += '\n\n';
    csvContent += `PROSPETTO RIEPILOGATIVO PER L'AEROMOBILE:,"${selectedAircraft}"\n`;
    csvContent += 'Totale Voli,Totale Minuti di Volo\n';
    csvContent += `${totalFlights},${totalMinutes}\n`;
    
    csvContent += '\n\n';
    csvContent += 'RIEPILOGO PER BATTERIA\n';
    csvContent += 'Numero Batteria,Totale Voli,Totale Minuti di Volo\n';

    Object.keys(batterySummary).sort().forEach(battery => {
        csvContent += `"${battery}",${batterySummary[battery].flights},${batterySummary[battery].minutes}\n`;
    });


    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Logbook_${selectedAircraft}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const filteredLogs = flightLogs.filter(log =>
    (log.aircraftName || '').toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => new Date(b.flightDate).getTime() - new Date(a.flightDate).getTime());

  return (
    <div className="bg-brand-gray-100 min-h-screen font-sans text-brand-gray-900">
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-red-600 tracking-tight">LOGBOOK DI VOLO UAS</h1>
          <p className="mt-2 text-lg text-red-500">Registro di volo digitale per UAS</p>
        </header>

        <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-3 mb-6">
            <button onClick={openModalForNew} className="flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-brand-blue hover:bg-opacity-90 transition-colors order-1">
              <PlusIcon /><span>Aggiungi Volo</span>
            </button>
            <button onClick={handlePrint} className="flex items-center justify-center px-4 py-2 border border-brand-gray-300 text-sm font-medium rounded-md text-brand-gray-700 bg-white hover:bg-brand-gray-100 transition-colors order-2">
              <PrintIcon /><span>Stampa Prospetti</span>
            </button>
            <div className="relative w-full sm:w-auto order-4 sm:order-3">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><SearchIcon /></div>
              <input type="text" placeholder="Seleziona Aeromobile..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-brand-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-brand-blue" />
            </div>
            <div className="flex items-center gap-2 order-3 sm:order-4">
              <button onClick={handleSaveToFile} className="flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-500 hover:bg-green-600 transition-colors"><SaveIcon /><span>Salva</span></button>
              <button onClick={triggerFileLoad} className="flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-500 hover:bg-green-600 transition-colors"><UploadIcon /><span>Carica</span></button>
              <input type="file" ref={fileInputRef} onChange={handleLoadFromFile} accept=".json" className="hidden" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-brand-gray-200">
              <thead className="bg-brand-gray-50">
                <tr>
                  {['Data', 'Luogo', 'Decollo', 'Atterraggio', 'Durata Volo (min)', 'Batteria', 'Aeromobile', 'Azioni'].map(header => (
                    <th key={header} scope="col" className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-brand-gray-500 uppercase tracking-wider">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-brand-gray-200">
                {filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-brand-gray-50">
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-brand-gray-900">{formatDate(log.flightDate)}</td>
                    <td className="px-3 sm:px-6 py-4 text-sm break-words text-brand-gray-900">{log.location}</td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-brand-gray-900">{log.takeoffTime}</td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-brand-gray-900">{log.landingTime}</td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-bold bg-yellow-100 text-center text-brand-gray-900">{calculateFlightDuration(log.takeoffTime, log.landingTime)}</td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-center text-brand-gray-900">{log.batteryNumber}</td>
                    <td className="px-3 sm:px-6 py-4 text-sm break-words text-brand-gray-900">{log.aircraftName}</td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button onClick={() => openModalForEdit(log)} className="text-brand-blue hover:text-blue-700 mr-3">Modifica</button>
                      <button onClick={() => handleDeleteLog(log.id)} className="text-red-600 hover:text-red-800">Elimina</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {flightLogs.length > 0 && filteredLogs.length === 0 && (
             <div className="text-center py-10"><p className="text-brand-gray-500">Nessun volo trovato per "{searchTerm}".</p></div>
          )}
           {flightLogs.length === 0 && (
             <div className="text-center py-10"><p className="text-brand-gray-500">Nessun volo registrato. Clicca su "+ Aggiungi Volo" per iniziare.</p></div>
          )}
        </div>
      </main>

      {isModalOpen && (
        <FlightFormModal
          log={editingLog}
          onSave={handleSaveLog}
          onClose={closeModal}
        />
      )}
    </div>
  );
};

export default App;