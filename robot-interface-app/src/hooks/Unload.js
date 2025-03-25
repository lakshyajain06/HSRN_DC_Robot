import { useEffect, useCallback } from 'react';
import corelink from "../corelink.lib";

const useUnloadCorelink = (workspace) => {
    const unloadCorelink = useCallback(() => {
        console.log("Unloading Corelink");
        corelink.disconnect({ types: 'browser-video' });
        corelink.disconnect({ types: 'browser-audio' });
        corelink.disconnect({ types: 'robot-control' });
        corelink.disconnect({ workspaces: 'Holodeck' });
        corelink.disconnect({ workspaces: workspace, types: 'robot-control' });
        corelink.disconnect({ workspaces: workspace, types: 'browser-video' });
        corelink.disconnect({ workspaces: workspace, types: 'browser-audio' });
    }, [workspace]);

    useEffect(() => {
        window.addEventListener('beforeunload', unloadCorelink);
        return () => {
            window.removeEventListener('beforeunload', unloadCorelink);
        };
    }, [unloadCorelink]);

    return unloadCorelink;
};

export default useUnloadCorelink;