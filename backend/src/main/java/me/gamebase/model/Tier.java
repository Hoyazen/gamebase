package me.gamebase.model;

// Les tiers d'une tier list, du meilleur au moins bon.
// Mêmes valeurs que les contraintes CHECK de la base (chk_tier_list_items_tier, chk_tier_list_tiers_tier).
//
// Un enum plutôt qu'un simple texte :
// - Java refuse une valeur inconnue (« Z ») avant même d'arriver à la base ;
// - l'ordre d'écriture ci-dessous donne l'ordre d'affichage : Tier.values() renvoie SSS, S, A, B, C, D.
//   Un tri alphabétique du texte aurait donné A, B, C, D, S, SSS.
public enum Tier {
    SSS, S, A, B, C, D
}
