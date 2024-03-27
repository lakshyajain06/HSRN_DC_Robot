import React from 'react';
import ControllerPage from './ControllerPage';
import corelink from "../corelink.lib"
import "../App.css"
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

console.log(corelink)
function Copyright(props) {
  return (
    <Typography variant="body2" color="text.secondary" align="center" {...props}>
      {'Copyright © '}
      <Link color="inherit" href="https://mui.com/">
        Your Website
      </Link>{' '}
      {new Date().getFullYear()}
      {'.'}
    </Typography>
  );
}

// function ErrorMessage( {showError, errorText} ) {
//   return (
//     <div>
//       {showError && (
//         {errorText}
//       )}
//     </div>
//   );
// }

// TODO remove, this demo shouldn't need to reset the theme.

const defaultTheme = createTheme();

export default function SignInPage( { handlePageChange }) {
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState("");
  const vertical = 'top';
  const horizontal = 'center';
  let showError = false;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    console.log(data.entries())
    for (const field of data.entries()) {
      const [fieldname, fieldvalue] = field;
      console.log("FIELDVALUE", fieldvalue);
      if (fieldvalue == "") {
        console.log("NULL FIELD VALUE")
        setError('Field values can not be null.')
        setOpen(true);
        return
      }
    }
    console.log("LOGIN:", {
      username : data.get('username'),
      password : data.get('password'),
      host : data.get('host'),
    });
    let credentials = {
      username : data.get('username'),
      password : data.get('password'),
    }
    let configs = {
      ControlIP : data.get('host'),
      ControlPort : 20012,
    }
    try {
      await corelink.connect(credentials, configs);
      handlePageChange('controller');
    } catch (error) {
      setError('Error logging in. Please check your credentials.');
      setOpen(true);
      console.log("ERROR logging in:", error);
      // await corelink.disconnect();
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
      <Container component="main" maxWidth="xs">
        <CssBaseline />
        <Box
          sx={{
            marginTop: 8,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <Avatar sx={{ m: 1, bgcolor: 'secondary.main' }}>
            <LockOutlinedIcon />
          </Avatar>
          <Typography component="h1" variant="h5">
            Sign in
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
            />
            <FormControlLabel
              control={<Checkbox value="remember" color="primary" />}
              label="Remember me"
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
              <Grid item xs>
                <Link href="#" variant="body2">
                  Forgot password?
                </Link>
              </Grid>
              <Grid item>
                <Link href="#" variant="body2">
                  {"Don't have an account? Sign Up"}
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
        <Copyright sx={{ mt: 8, mb: 4 }} />
      </Container>
    </ThemeProvider>
  );
}