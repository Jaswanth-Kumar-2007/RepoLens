import LOGINPAGE from "./pages/login.tsx"
import REGISTERPAGE from "./pages/register.tsx"
import { BrowserRouter,Routes,Route } from "react-router-dom"

function App(){
  return(
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LOGINPAGE/>}/>
        <Route path="/register" element={<REGISTERPAGE/>}/>
      </Routes>
    </BrowserRouter>
  )
}

export default App