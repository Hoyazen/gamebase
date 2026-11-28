package me.gamebase.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

// Du code à lancer quand la transaction PostgreSQL en cours se termine.
// Sert à garder MongoDB cohérent avec PostgreSQL, qui n'ont pas de transaction commune
// (voir plan-etape-4.md, partie 2 : « PostgreSQL décide, MongoDB suit ») :
//   - afterRollback : PostgreSQL a annulé, on défait l'écriture MongoDB déjà faite (compensation) ;
//   - afterCommit : PostgreSQL a validé, on peut faire l'écriture MongoDB qui doit venir après (suppression).
//
// Spring garde ces actions avec la transaction en cours (TransactionSynchronizationManager).
// C'est une classe à part, plutôt qu'un appel direct dans le service, pour que les tests unitaires
// du service puissent la remplacer par un mock et vérifier ce qui est enregistré.
// À appeler seulement dans une méthode @Transactional : sinon Spring lance une IllegalStateException.
@Component
public class TransactionHooks {

    public void afterRollback(Runnable action) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) {
                    action.run();
                }
            }
        });
    }

    public void afterCommit(Runnable action) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }
}
