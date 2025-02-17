import React, {useState, useRef} from 'react';
import corelink from "../corelink.lib"

const useConnect = ({connection}) => {

    // States
    const [authenticated, setAuthenticated] = useState(false);

    // Refs
    const myReceiverID = useRef(null);

    // TODO: IMPLEMENT AUTHENTICATION

    return {
        authenticated,
        myReceiverID
    };
}

export default useConnect;