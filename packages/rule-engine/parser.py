import yaml
from pathlib import Path
from typing import Dict, Any

class RuleParser:
    """
    Parses BIM Doctor rules from YAML files.
    """
    def __init__(self, rules_dir: str):
        self.rules_dir = Path(rules_dir)

    def parse_all(self) -> Dict[str, Any]:
        """
        Parses all YAML rule files in the rules directory.
        """
        rules = {}
        if not self.rules_dir.exists():
            return rules
            
        for filepath in self.rules_dir.glob("*.yaml"):
            with open(filepath, "r", encoding="utf-8") as f:
                try:
                    rule_data = yaml.safe_load(f)
                    if "rule_id" in rule_data:
                        rules[rule_data["rule_id"]] = rule_data
                except Exception as e:
                    print(f"Error parsing {filepath}: {e}")
        return rules

    def parse_file(self, filepath: str) -> Any:
        with open(filepath, "r", encoding="utf-8") as f:
            return yaml.safe_load(f)
