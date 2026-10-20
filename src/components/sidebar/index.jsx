/* eslint-disable */

import { HiX } from "react-icons/hi";
import Links from "./components/Links";
import routes from "routes.js";
import logo from "assets/img/dashboards/logo.jpg"
import newLogo from "assets/img/dashboards/newLogo.png"

const Sidebar = ({ open, onClose }) => {
  return (
    <div
      className={`sm:none duration-175 linear fixed !z-50 flex h-screen min-h-0 flex-col bg-white pb-6 shadow-2xl shadow-white/5 transition-all dark:!bg-navy-800 dark:text-white md:!z-50 lg:!z-50 xl:!z-0 ${
        open ? "translate-x-0" : "-translate-x-96"
      }`}
    >
      <span
        className="absolute right-4 top-4 block cursor-pointer xl:hidden"
        onClick={onClose}
      >
        <HiX />
      </span>

      <div className={`mx-[56px] mt-[50px] flex items-center`}>
        <img
          src={newLogo}
          alt="SabiGuy Admin Logo"
          className="h-10 w-auto object-contain"
        />
      </div>
      <div className="mb-7 mt-[58px] h-px bg-gray-300 dark:bg-white/30" />
      {/* Nav item */}

      <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
        <ul className="pt-1">
          <Links routes={routes} />
        </ul>
      </nav>
      {/* Nav item end */}
    </div>
  );
};

export default Sidebar;
