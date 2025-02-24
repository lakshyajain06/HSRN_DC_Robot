import React from 'react';
import { Box, Container, TextField, Button, Typography, Link } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router-dom';
import logo from '../img/HighSpeedResearchNetwork_white.png';

const SignInForm = () => {
  const theme = useTheme();

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Banner */}
      <Box sx={{ 
        width: '100%', 
        backgroundColor: '#57068c', 
        padding: theme.spacing(2),
        display: 'flex',
        alignItems: 'center'
      }}>
        <Box
          component="img"
          src={logo}
          alt="Logo"
          sx={{
            height: 40,
            marginLeft: theme.spacing(4)
          }}
        />
      </Box>

      {/* Content */}
      <Container maxWidth="sm" sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        flex: 1,
        py: theme.spacing(4)
      }}>
        <Box
          sx={{
            width: '100%',
            maxWidth: 400,
            textAlign: 'center',
            padding: theme.spacing(4),
            backgroundColor: '#fff',
            boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)',
            borderRadius: theme.spacing(1),
          }}
        >
          <Typography component="h1" variant="h5" sx={{ fontWeight: 'bold', marginBottom: theme.spacing(2) }}>
            Sign In for Data Center Robot
          </Typography>
          <Box component="form" noValidate sx={{ mt: 1 }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="email"
              label="Email"
              name="email"
              autoComplete="email"
              autoFocus
              sx={{ marginBottom: theme.spacing(2) }}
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
              sx={{ marginBottom: theme.spacing(2) }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{
                backgroundColor: '#57068c',
                '&:hover': {
                  backgroundColor: '#450573',
                },
                padding: theme.spacing(1.5),
                marginBottom: theme.spacing(2),
              }}
            >
              Sign In
            </Button>
            <Typography>
              Don't have an account?{' '}
              <RouterLink to="/signup" style={{ textDecoration: 'none', color: '#57068c' }}>
                Sign up
              </RouterLink>
            </Typography>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default SignInForm;