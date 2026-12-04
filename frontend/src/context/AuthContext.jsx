//Normally in React, if we log in on the Login page, other pages like Navbar or BookDetail wouldn't know who we are unless we passed your name down through every single file manually. Also, if we hit the browser's Refresh button, React normally wipes its memory and forgets you logged in. so this file solves both problems
import { createContext, useEffect, useState, useContext } from "react";// createContext(so that any page in our app can look up who is curently logged in)
import axios from "axios";

const AuthContext = createContext();

export function AuthProvider({ children }) {//children represents every page in our app
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user")//storage of a user's browse r that survives page refreshes and closing tabs.
    return saved ? JSON.parse(saved) : null // Json.parse turns that text back into a usable object 
  });
  const [token, setToken] = useState(() => localStorage.getItem("token") || null); //To check the localstorage for our saved JWT string that backend gave us when we logged in

  useEffect(() => {
    if (token) {
      // When we are logged in it attaches a bearer token to every api call
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      localStorage.setItem("token", token)
    }
    else {
      //Removes JWT token from axios when we are not logged in
      delete axios.defaults.headers.common["Authorization"];
      localStorage.removeItem("token")//Removes from browser storage
    }

  }, [token]
  );

  //this runs after the password is correct
  function loginUser(userData, jwtToken) {
    setUser(userData)//saves profile
    setToken(jwtToken)//saves jwt token to react memory
    localStorage.setItem("user", JSON.stringify(userData))
  }
  //runs when you click logout
  function logoutUser() {
    setUser(null)
    setToken(null)
    localStorage.removeItem("user");
    localStorage.removeItem("token");

    delete axios.defaults.headers.common["Authorization"];
  }

  //Broadcasts user, token, loginUser, and logoutUser to every page wrapped inside {children}
  return (
    <AuthContext.Provider value={{ user, token, loginUser, logoutUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
