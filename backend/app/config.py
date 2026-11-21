from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./dev.db"
    jwt_secret: str = "change-me-too"
    token_minutes: int = 720
    ai_bridge_url: str = ""                           # local testing only: Claude Code on this computer, see ../ai-bridge. Never set on a deployed server
    ai_bridge_token: str = ""
    anthropic_api_key: str = ""                       # optional: call the Claude API directly instead of the bridge
    ai_daily_limit: int = 30                          # AI answers per person per day on the server key (0 = no limit); own keys are not limited
    weekly_scheduler: bool = True                     # make each farm's weekly PDF on Sunday evening
    web_dir: str = ""
    site_dir: str = ""                                # the home page (site/); empty = the site/ folder of this repository
    private_dir: str = "private"
    uploads_dir: str = "uploads"
    device_api_key: str = "change-me"
    cors_origins: str = "http://localhost:5173,http://localhost,https://localhost,capacitor://localhost,null"
    weather_url: str = "https://api.open-meteo.com/v1/forecast"

    aquafarm_bridge_enabled: bool = False
    aquafarm_bridge_url: str = ""
    aquafarm_bridge_interval: float = Field(default=15, gt=0, allow_inf_nan=False)
    aquafarm_pump_max_minutes: float = Field(default=2, ge=0.05, le=2)

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
