import { KeyRound, Save, User } from "lucide-react";
import { useEffect, useState } from "react";
import { useAxios } from "../hooks/useAxios";

const ProfileSettings = () => {
  const [activeTab, setActiveTab] = useState("profile");
  const [profileData, setProfileData] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
  });
  const [passwordData, setPasswordData] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [alerts, setAlerts] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { api } = useAxios();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/profile/");
        setProfileData({
          username: response.data.username || "",
          email: response.data.email || "",
          first_name: response.data.first_name || "",
          last_name: response.data.last_name || "",
        });
      } catch (error) {
        console.error("Could not load profile:", error);
        setAlerts({
          type: "danger",
          message: "Could not load your profile. Please refresh and try again.",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [api]);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setAlerts(null);

    try {
      const response = await api.patch("/profile/", profileData);
      setProfileData({
        username: response.data.username || "",
        email: response.data.email || "",
        first_name: response.data.first_name || "",
        last_name: response.data.last_name || "",
      });
      window.dispatchEvent(new Event("profile-updated"));
      setAlerts({
        type: "success",
        message: "Profile updated successfully.",
      });
    } catch (error) {
      console.error("Could not update profile:", error);
      setAlerts({
        type: "danger",
        message:
          Object.values(error.response?.data || {})
            .flat()
            .join(" ") || "Could not update your profile. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setAlerts(null);

    try {
      const response = await api.post(
        "/profile/change-password/",
        passwordData
      );
      setPasswordData({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
      setAlerts({ type: "success", message: response.data.detail });
    } catch (error) {
      console.error("Could not change password:", error);
      setAlerts({
        type: "danger",
        message:
          Object.values(error.response?.data || {})
            .flat()
            .join(" ") || "Could not change your password. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const updateProfileField = (field, value) => {
    setProfileData((currentProfile) => ({
      ...currentProfile,
      [field]: value,
    }));
  };

  const updatePasswordField = (field, value) => {
    setPasswordData((currentPassword) => ({
      ...currentPassword,
      [field]: value,
    }));
  };

  return (
    <div className="col-lg-9 mt-4">
      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="mb-4">
            <h2 className="mb-1">Account Settings</h2>
            <p className="text-muted mb-0">
              Update your profile details or change your password.
            </p>
          </div>

          {alerts && (
            <div className={`alert alert-${alerts.type}`} role="alert">
              {alerts.message}
            </div>
          )}

          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white">
              <ul className="nav nav-tabs card-header-tabs">
                <li className="nav-item">
                  <button
                    type="button"
                    className={`nav-link ${
                      activeTab === "profile" ? "active" : ""
                    }`}
                    onClick={() => setActiveTab("profile")}
                  >
                    <User size={18} className="me-2" />
                    Edit profile
                  </button>
                </li>
                <li className="nav-item">
                  <button
                    type="button"
                    className={`nav-link ${
                      activeTab === "password" ? "active" : ""
                    }`}
                    onClick={() => setActiveTab("password")}
                  >
                    <KeyRound size={18} className="me-2" />
                    Change password
                  </button>
                </li>
              </ul>
            </div>

            <div className="card-body p-4">
              {isLoading ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading profile...</span>
                  </div>
                </div>
              ) : activeTab === "profile" ? (
                <form onSubmit={handleProfileSubmit}>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label" htmlFor="username">
                        Username
                      </label>
                      <input
                        id="username"
                        className="form-control"
                        value={profileData.username}
                        onChange={(event) =>
                          updateProfileField("username", event.target.value)
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label" htmlFor="email">
                        Email address
                      </label>
                      <input
                        id="email"
                        type="email"
                        className="form-control"
                        value={profileData.email}
                        onChange={(event) =>
                          updateProfileField("email", event.target.value)
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label" htmlFor="first-name">
                        First name
                      </label>
                      <input
                        id="first-name"
                        className="form-control"
                        value={profileData.first_name}
                        onChange={(event) =>
                          updateProfileField("first_name", event.target.value)
                        }
                      />
                    </div>
                    <div className="col-md-6 mb-4">
                      <label className="form-label" htmlFor="last-name">
                        Last name
                      </label>
                      <input
                        id="last-name"
                        className="form-control"
                        value={profileData.last_name}
                        onChange={(event) =>
                          updateProfileField("last_name", event.target.value)
                        }
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isSaving}
                  >
                    <Save size={18} className="me-2" />
                    {isSaving ? "Saving..." : "Save profile"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handlePasswordSubmit}>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="current-password">
                      Current password
                    </label>
                    <input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      className="form-control"
                      value={passwordData.current_password}
                      onChange={(event) =>
                        updatePasswordField(
                          "current_password",
                          event.target.value
                        )
                      }
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="new-password">
                      New password
                    </label>
                    <input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      className="form-control"
                      value={passwordData.new_password}
                      onChange={(event) =>
                        updatePasswordField("new_password", event.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="mb-4">
                    <label className="form-label" htmlFor="confirm-password">
                      Confirm new password
                    </label>
                    <input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      className="form-control"
                      value={passwordData.confirm_password}
                      onChange={(event) =>
                        updatePasswordField(
                          "confirm_password",
                          event.target.value
                        )
                      }
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isSaving}
                  >
                    <KeyRound size={18} className="me-2" />
                    {isSaving ? "Changing..." : "Change password"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettings;
