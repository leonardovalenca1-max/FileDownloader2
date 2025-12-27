import { AgentStatus, LogEntry, AgentConfig, ExtractedData } from '../types';

// Mock data generation
const generateMockData = (state: string): ExtractedData[] => {
  const brands = ['Stiiizy', 'Wyld', 'Jeeter', 'Raw Garden', 'Kiva', 'Camino', 'PlugPlay'];
  return brands.map(brand => ({
    state,
    brand,
    volume: Math.floor(Math.random() * 50000) + 10000,
    change: parseFloat((Math.random() * 20 - 5).toFixed(1))
  })).sort((a, b) => b.volume - a.volume);
};

// Helper to generate content (Simulated XLSX structure as text for demo purposes)
const generateReportContent = (data: ExtractedData[]) => {
  const header = "State,Brand,Volume,Change%\n";
  const rows = data.map(d => `${d.state},${d.brand},${d.volume},${d.change}`).join("\n");
  return header + rows;
};

export const runAutomationSimulation = (
  config: AgentConfig,
  onLog: (log: LogEntry) => void,
  onStatusChange: (status: AgentStatus) => void,
  onDataExtracted: (data: ExtractedData[]) => void
) => {
  let isCancelled = false;
  
  const addLog = (level: LogEntry['level'], message: string) => {
    if (isCancelled) return;
    onLog({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      level,
      message,
    });
  };

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const getFormattedDate = () => {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${mm}${dd}${yyyy}`;
  };

  const run = async () => {
    onStatusChange(AgentStatus.RUNNING);
    addLog('info', 'Initializing HoodieBot Agent v2.2.0 (XLSX Support)...');
    await delay(1000);

    if (config.fileSystemHandle) {
      addLog('success', `Connected to local directory: ${config.fileSystemHandle.name}`);
    } else {
      addLog('warn', 'No local directory connected. Running in Simulation Mode (No files will be saved).');
    }

    if (!config.username) {
      addLog('error', 'Missing credentials. Aborting.');
      onStatusChange(AgentStatus.FAILED);
      return;
    }

    addLog('info', `Target Login URL: ${config.loginUrl}`);
    addLog('info', 'Securely retrieving credentials from Vault...');
    await delay(800);
    addLog('info', `Authenticating as user: ${config.username}`);
    await delay(1500);
    addLog('success', 'Authentication successful. Dashboard loaded.');
    
    addLog('info', 'Navigating to "Market Intelligence" > "Reports"...');
    await delay(1200);

    const activeStates = config.states.filter(s => s.enabled);
    const allData: ExtractedData[] = [];
    const dateStr = getFormattedDate();
    const yearMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    
    // Create Date Folder if real FS
    let dateDirHandle: any = null;
    if (config.fileSystemHandle && !isCancelled) {
       try {
         dateDirHandle = await config.fileSystemHandle.getDirectoryHandle(yearMonth, { create: true });
         addLog('info', `Verified/Created local folder: ./${yearMonth}/`);
       } catch (e) {
         addLog('error', `Failed to create folder ${yearMonth}: ${e}`);
       }
    }

    for (const state of activeStates) {
      if (isCancelled) break;
      
      const stateData = generateMockData(state.abbreviation);
      
      addLog('info', `[${state.abbreviation}] Filtering and processing data...`);
      await delay(1000);

      const filename = `Hoodie_${state.abbreviation}_${dateStr}_Leaderboard.xlsx`;
      let downloadSuccess = false;

      // Retry Logic
      for (let attempt = 1; attempt <= 2; attempt++) {
        if (isCancelled) break;
        if (attempt > 1) addLog('warn', `[${state.abbreviation}] Retrying export...`);

        // --- EXPORT/WRITE STEP ---
        if (config.fileSystemHandle && dateDirHandle) {
            try {
                addLog('info', `[${state.abbreviation}] Writing to disk (Attempt ${attempt})...`);
                
                const fileHandle = await dateDirHandle.getFileHandle(filename, { create: true });
                const writable = await fileHandle.createWritable();
                
                // Simulate "Corruption" randomly (5% chance to write empty file)
                const isCorrupt = Math.random() > 0.95; 
                const content = isCorrupt ? "" : generateReportContent(stateData);
                
                await writable.write(content);
                await writable.close();
                await delay(500); // Wait for FS flush
            } catch (err: any) {
                addLog('error', `[${state.abbreviation}] Disk Write Error: ${err.message}`);
            }
        } else {
            // Simulation
            addLog('info', `[${state.abbreviation}] Simulating export...`);
            await delay(1000);
        }

        // --- VALIDATION STEP (REAL) ---
        addLog('info', `[${state.abbreviation}] Validating file integrity...`);
        await delay(300);

        let isValid = false;
        let failureReason = "";

        if (config.fileSystemHandle && dateDirHandle) {
             try {
                // Real Validation on Physical Disk
                const fileHandle = await dateDirHandle.getFileHandle(filename);
                const file = await fileHandle.getFile();
                
                const exists = true; // If getFileHandle didn't throw, it exists
                const size = file.size;
                // Validation: Check strictly for .xlsx extension and date pattern
                const nameValid = /^Hoodie_[A-Z]{2}_\d{8}_Leaderboard\.xlsx$/.test(filename);

                if (size > 0 && nameValid) {
                    isValid = true;
                    addLog('success', `[${state.abbreviation}] File Validated: ${size} bytes confirmed on disk.`);
                    addLog('success', `[${state.abbreviation}] LOCATION: ./${yearMonth}/${filename}`);
                } else {
                    if (size === 0) failureReason = "File size is 0 bytes (Empty/Corrupt)";
                    else if (!nameValid) failureReason = "Filename pattern mismatch";
                }
             } catch (err) {
                 failureReason = "File not found on disk";
             }
        } else {
            // Simulated Validation
            const simSize = Math.random() > 0.95 ? 0 : 45000;
            if (simSize > 0) {
                isValid = true;
                addLog('success', `[${state.abbreviation}] (Simulated) Validation Passed.`);
            } else {
                failureReason = "File size is 0 bytes";
            }
        }

        if (isValid) {
            downloadSuccess = true;
            break;
        } else {
            addLog('error', `[${state.abbreviation}] Validation Failed: ${failureReason}`);
            await delay(1000); // Backoff before retry
        }
      }

      // --- ERROR HANDLING (MOVE TO ERROR FOLDER) ---
      if (!downloadSuccess && !isCancelled) {
          addLog('error', `[${state.abbreviation}] Extraction failed after retries.`);
          
          if (config.fileSystemHandle) {
              try {
                  const errorDir = await config.fileSystemHandle.getDirectoryHandle("errors", { create: true });
                  const errFileHandle = await errorDir.getFileHandle(filename, { create: true });
                  const writable = await errFileHandle.createWritable();
                  // Write a placeholder to indicate failed extraction
                  await writable.write("FAILED_EXTRACTION_LOG"); 
                  await writable.close();
                  addLog('warn', `[${state.abbreviation}] MOVED TO: ./errors/${filename}`);
              } catch (e) {
                  addLog('error', `Could not move to error folder: ${e}`);
              }
          }
      } else if (downloadSuccess && !isCancelled) {
          allData.push(...stateData);
      }
    }

    if (!isCancelled) {
      onDataExtracted(allData);
      addLog('success', 'Batch process completed.');
      onStatusChange(AgentStatus.COMPLETED);
    }
  };

  run();

  return () => {
    isCancelled = true;
    addLog('warn', 'Operation cancelled by user.');
    onStatusChange(AgentStatus.IDLE);
  };
};