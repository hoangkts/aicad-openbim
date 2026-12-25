from typing import Any, Dict, List

class CoreRules:
    @staticmethod
    def evaluate_has_property(entity: Any, condition: Dict) -> bool:
        """Evaluate if an entity has a specific property."""
        prop_name = condition.get("property")
        # Pseudo-implementation for IfcOpenShell entity
        return hasattr(entity, prop_name)

    @staticmethod
    def evaluate_string_length(entity: Any, condition: Dict) -> bool:
        prop_name = condition.get("property")
        expected_len = condition.get("value")
        val = getattr(entity, prop_name, "")
        if condition.get("operator") == "Equals":
            return len(val) == expected_len
        return False

    @staticmethod
    def evaluate_has_pset(entity: Any, condition: Dict) -> bool:
        pset_name = condition.get("pset_name")
        # Pseudo-implementation: iterate over IsDefinedBy to find PropertySet
        if hasattr(entity, "IsDefinedBy"):
            for rel in entity.IsDefinedBy:
                if rel.is_a("IfcRelDefinesByProperties"):
                    prop_def = rel.RelatingPropertyDefinition
                    if prop_def.is_a("IfcPropertySet") and prop_def.Name == pset_name:
                        return True
        return False

    @staticmethod
    def evaluate_unique_geometry(entity: Any, condition: Dict) -> bool:
        # Requires context of other entities. Placeholder.
        return True

    @staticmethod
    def evaluate_hard_clash(entity: Any, condition: Dict) -> bool:
        # Requires clash detection engine (e.g. IfcOpenShell clash or bounding box). Placeholder.
        return True

def evaluate_rule(entity: Any, rule: Dict) -> List[Dict]:
    """
    Evaluates an entity against a rule.
    Returns a list of issue dictionaries if violations are found.
    """
    issues = []
    for cond in rule.get("conditions", []):
        cond_type = cond.get("type")
        passed = True
        
        if cond_type == "HasProperty":
            passed = CoreRules.evaluate_has_property(entity, cond)
        elif cond_type == "StringLength":
            passed = CoreRules.evaluate_string_length(entity, cond)
        elif cond_type == "HasPropertySet":
            passed = CoreRules.evaluate_has_pset(entity, cond)
        elif cond_type == "UniqueGeometry":
            passed = CoreRules.evaluate_unique_geometry(entity, cond)
        elif cond_type == "HardClash":
            passed = CoreRules.evaluate_hard_clash(entity, cond)
            
        if not passed:
            issues.append({
                "rule_id": rule.get("rule_id"),
                "severity": rule.get("severity"),
                "message": f"Violation of {cond_type} for entity {getattr(entity, 'GlobalId', 'Unknown')}",
                "entity_guid": getattr(entity, 'GlobalId', None)
            })
    return issues
