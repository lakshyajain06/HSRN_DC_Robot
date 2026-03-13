import React from "react";
import { useNavigate } from "react-router-dom";
import corelink from "../corelink.lib";
import "../styles/App.css";
import { saveCorelinkCredentials } from "../utils/corelinkUtils";

// MUI Imports
import {
  LockOutlined,
  Close,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material/";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import CssBaseline from "@mui/material/CssBaseline";
import TextField from "@mui/material/TextField";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Container from "@mui/material/Container";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import Snackbar from "@mui/material/Snackbar";
import IconButton from "@mui/material/IconButton";

const defaultTheme = createTheme();

export default function SignInPage({ connection, updateConnection }) {
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);

  const vertical = "top";
  const horizontal = "center";
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setShowPassword(false);
    const data = new FormData(event.currentTarget);
    for (const field of data.entries()) {
      const [fieldname, fieldvalue] = field;
      if (typeof fieldvalue === "string" && fieldvalue.trim() === "") {
        console.log("NULL FIELD VALUE");
        setError("All fields are required.");
        setOpen(true);
        return;
      }
    }

    let credentials = {
      username: data.get("username"),
      password: data.get("password"),
    };
    let configs = {
      ControlIP: data.get("host"),
      ControlPort: 20012,
    };
    try {
      await corelink.connect(credentials, configs);

      // Store credentials in localStorage for reconnection on page reload (password is encrypted)
      await saveCorelinkCredentials(credentials, configs);

      let updatedUser = { user: data.get("username") };
      updateConnection(updatedUser);
      navigate("/prelanding");
    } catch (error) {
      console.log("ERROR caught:", error);
      if (error.currentTarget instanceof WebSocket) {
        setError("Error logging in: Invalid host.");
      } else {
        setError("Error logging in: Please check your credentials.");
      }
      setOpen(true);
    }
    return;
  };

  const handleClose = (event, reason) => {
    if (reason === "clickaway") {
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
        <Close fontSize="small" />
      </IconButton>
    </React.Fragment>
  );

  return (
    <ThemeProvider theme={defaultTheme}>
      <Container
        component="main"
        maxWidth="xs"
        sx={{
          bgcolor: "#fafafa", // light background (optional)
          p: 4, // padding around the form
          borderRadius: 3, // rounded corners
          boxShadow: 3, // subtle shadow
          mt: 8, // margin top
        }}
      >
        <CssBaseline />
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            p: 2,
          }}
        >
          <Avatar sx={{ m: 1, bgcolor: "secondary.main" }}>
            <LockOutlined />
          </Avatar>
          <Typography component="h1" variant="h5">
            Sign In to Data Center Robot
          </Typography>
          <Box
            component="form"
            onSubmit={handleSubmit}
            noValidate
            sx={{ mt: 1 }}
          >
            <TextField
              margin="normal"
              required
              fullWidth
              id="username"
              label="Username"
              name="username"
              autoComplete="Username"
              defaultValue="Testuser"
              autoFocus
            />
            <Box sx={{ position: "relative" }}>
              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="Password"
                type={showPassword ? "text" : "password"}
                id="password"
                autoComplete="current-password"
                defaultValue="Testpassword"
              ></TextField>
              <Button
                variant="text"
                sx={{
                  position: "absolute",
                  right: 8,
                  top: "calc(50% - 12px)",
                  minWidth: 0,
                  minHeight: 0,
                  padding: 0,
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  display: { xs: "none", sm: "inline-flex" },
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPassword((prev) => !prev);
                }}
              >
                {showPassword ? (
                  <VisibilityOff sx={{ m: 0 }} />
                ) : (
                  <Visibility sx={{ m: 0 }} />
                )}
              </Button>
            </Box>
            <TextField
              margin="normal"
              required
              fullWidth
              name="host"
              label="Host"
              type="text"
              id="Host"
              autoComplete="current-host"
              defaultValue="127.0.0.1"
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
            >
              Sign In
            </Button>
            {/* <Grid container>
              <Grid item>
                <Link href="/signup" variant="body2">
                  Don't have an account? Sign up now
                </Link>
              </Grid>
            </Grid> */}
            <Snackbar
              anchorOrigin={{ vertical, horizontal }}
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
