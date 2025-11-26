import corelink from '../corelink.lib';

/**
 * Attempts to reconnect to corelink using saved credentials from localStorage
 * @returns {Promise<boolean>} Returns true if reconnection was attempted, false if no credentials found
 */
export const reconnectCorelink = async () => {
  console.log('[reconnectCorelink] Starting reconnection attempt...');
  
  try {
    const savedCredentials = localStorage.getItem('corelinkCredentials');
    const savedConfigs = localStorage.getItem('corelinkConfigs');
    
    if (!savedCredentials || !savedConfigs) {
      console.log('[reconnectCorelink] No saved credentials found in localStorage');
      return false;
    }
    
    console.log('[reconnectCorelink] Found saved credentials, parsing...');
    const credentials = JSON.parse(savedCredentials);
    const configs = JSON.parse(savedConfigs);
    
    console.log('[reconnectCorelink] Calling corelink.connect() with:', {
      username: credentials.username,
      host: configs.ControlIP,
      port: configs.ControlPort
    });
    
    await corelink.connect(credentials, configs)
      .then(() => {
        console.log('[reconnectCorelink] ✅ Successfully connected to corelink');
      })
      .catch((error) => {
        console.log('[reconnectCorelink] ⚠️ Connection attempt result:', error.message || 'Already connected or connection handled');
      });
    
    console.log('[reconnectCorelink] Reconnection process completed');
    return true;
  } catch (error) {
    console.error('[reconnectCorelink] ❌ Error during reconnection attempt:', error);
    return false;
  }
};

/**
 * Saves corelink credentials to localStorage
 * @param {Object} credentials - The credentials object {username, password}
 * @param {Object} configs - The config object {ControlIP, ControlPort}
 * @returns {boolean} Returns true if save was successful
 */
export const saveCorelinkCredentials = (credentials, configs) => {
  try {
    localStorage.setItem('corelinkCredentials', JSON.stringify(credentials));
    localStorage.setItem('corelinkConfigs', JSON.stringify(configs));
    console.log('[saveCorelinkCredentials] ✅ Credentials saved to localStorage');
    return true;
  } catch (error) {
    console.error('[saveCorelinkCredentials] ❌ Error saving credentials to localStorage:', error);
    return false;
  }
};

/**
 * Retrieves corelink credentials from localStorage
 * @returns {Object|null} Returns {credentials, configs} or null if not found
 */
export const getCorelinkCredentials = () => {
  try {
    const savedCredentials = localStorage.getItem('corelinkCredentials');
    const savedConfigs = localStorage.getItem('corelinkConfigs');
    
    if (savedCredentials && savedConfigs) {
      return {
        credentials: JSON.parse(savedCredentials),
        configs: JSON.parse(savedConfigs)
      };
    }
    return null;
  } catch (error) {
    console.error('[getCorelinkCredentials] ❌ Error retrieving credentials from localStorage:', error);
    return null;
  }
};

/**
 * Clears corelink credentials from localStorage
 */
export const clearCorelinkCredentials = () => {
  try {
    localStorage.removeItem('corelinkCredentials');
    localStorage.removeItem('corelinkConfigs');
    console.log('[clearCorelinkCredentials] ✅ Credentials cleared from localStorage');
  } catch (error) {
    console.error('[clearCorelinkCredentials] ❌ Error clearing credentials:', error);
  }
};
