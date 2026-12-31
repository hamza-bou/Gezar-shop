import { BrowserRouter, Route, Routes } from "react-router";
import { CatalogPage } from "./features/catalog/pages/CatalogPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CatalogPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
