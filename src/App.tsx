import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { ConversationsLauncher } from "@/components/conversations/ConversationsLauncher";
import { AppRouter } from "@/routes/AppRouter";

function App() {
  const { pathname, hash } = useLocation();
  const navigation = useNavigationType();
  useLayoutEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else if (navigation === "PUSH") {
      window.scrollTo(0, 0);
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }
  }, [pathname, hash, navigation]);

  return (
    <>
      <AppRouter />
      <ConversationsLauncher />
    </>
  );
}

export default App;
