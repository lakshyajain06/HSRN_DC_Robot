import React from 'react';
import { useEffect } from 'react';
import corelink from "../corelink.lib"
import "../styles/App.css"

// MUI Imports
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Link from '@mui/material/Link';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import Snackbar from '@mui/material/Snackbar';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';

import {useNavigate} from "react-router-dom"

const defaultTheme = createTheme();

export default function SignInPage({ connection, updateConnection }) {
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState("");
  const vertical = 'top';
  const horizontal = 'center';
  const navigate = useNavigate();
  let showError = false;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    for (const field of data.entries()) {
      const [fieldname, fieldvalue] = field;
      if (fieldvalue == "") {
        console.log("NULL FIELD VALUE")
        setError('Field values can not be null.')
        setOpen(true);
        return
      }
    }
    let credentials = {
      username : data.get('username'),
      password : data.get('password'),
    }
    let configs = {
      ControlIP : data.get('host'),
      ControlPort : 20012,
    }
    // Debug: Log what we're sending
    console.log("Attempting login with:", {
      username: credentials.username,
      host: configs.ControlIP,
      port: configs.ControlPort
    });

    try {
      // Enable debug mode to see corelink internal logs
      if (corelink.setDebug) {
        corelink.setDebug(true);
      }
      
      // Reset corelink state before login to prevent session conflicts
      if (corelink.reset) {
        await corelink.reset();
        console.log("Corelink reset before login");
      }
      
      await corelink.connect(credentials, configs);
      let updatedUser = {'user' : data.get('username')}
      updateConnection(updatedUser)
      navigate("/landing");

    } catch (error) {
      // Comprehensive error logging
      console.log("=== LOGIN ERROR DEBUG ===");
      console.log("Full error object:", error);
      console.log("Error message:", error.message);
      console.log("Error name:", error.name);
      console.log("Error stack:", error.stack);
      console.log("========================");
      
      // Parse and show meaningful error messages
      let errorMsg = 'Error logging in: ';
      
      if (error.message === 'Problem loggin in') {
        errorMsg += 'Authentication failed. Please check your username and password.';
      } else if (error.message) {
        // Extract actual error if it contains status code
        const match = error.message.match(/^(.+?)\s*\((\d+)\)$/);
        if (match) {
          errorMsg += match[1]; // Show just the message part
        } else {
          errorMsg += error.message;
        }
      } else {
        errorMsg += 'Unknown error occurred';
      }
      
      setError(errorMsg);
      setOpen(true);
    }
    return;
  };

  const handleClose = (event, reason) => {
    if (reason === 'clickaway') {
      return;
    }

    setOpen(false);
  };

  const action = (
    <React.Fragment>
      <IconButton
        size="small"
        aria-label="close"
        color="inherit"
        onClick={handleClose}
      >
        <CloseIcon fontSize="small" />
      </IconButton>
    </React.Fragment>
  );

  return (
    <ThemeProvider theme={defaultTheme}>
      <Container component="main" maxWidth="xs"
      sx={{
        bgcolor: '#fafafa',      // light background (optional)
        p: 4,                    // padding around the form
        borderRadius: 3,         // rounded corners
        boxShadow: 3,            // subtle shadow
        mt: 8                    // margin top
      }}
      >
        <CssBaseline />
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            p:2,
          }}
        >
          <Avatar sx={{ m: 1, bgcolor: 'secondary.main' }}>
            <LockOutlinedIcon />
          </Avatar>
          <Typography component="h1" variant="h5">
            Sign In to Data Center Robot
          </Typography>
          <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 1 }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="username"
              label="Username"
              name="username"
              autoComplete="Username"
              autoFocus
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type="password"
              id="password"
              autoComplete="current-password"
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="host"
              label="Host"
              type="text"
              id="Host"
              autoComplete="current-host"
              defaultValue="corelink.hsrn.nyu.edu"
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
            >
              Sign In
            </Button>
            <Grid container>
              <Grid item>
                <Link href="/signup" variant="body2"> 
                  Don't have an account? Sign up now
                </Link>
              </Grid>
            </Grid>
            <Snackbar
              anchorOrigin = {{vertical, horizontal}}
              open={open}
              autoHideDuration={5000}
              onClose={handleClose}
              message={error}
              action={action}
            />
          </Box>
        </Box>
      </Container>
    </ThemeProvider>
  );
}